const AWS = require('aws-sdk');
const AWSMock = require('aws-sdk-mock');

AWSMock.setSDKInstance(AWS);

const { handler } = require('../index.js');

describe('Coupon event publisher', () => {

  afterEach(() => {
    AWSMock.restore('Kinesis');
  });

  test('Should publish the event to the coupons stream', async () => {
    const couponEvent = {
      event_id: '87dff2de32be4d0f51257b5b5074754241fb9055',
      event_type: 'coupon_created',
      provider_id: 'FAIRMONT',
      campaign_id: 'CHRISTMAS2022',
      coupon_id: '319326de971100158f6fa0daeec978fba1f17e4b',
      title: 'Save 20% on Fairmont hotels',
      description: 'Save 20% on Fairmont hotels when you book your stay through December 2022',
      coupon_code: 'SAVE20',
      start_date: '1669852800',
      end_date: '1672444800'
    };

    AWSMock.mock('Kinesis', 'putRecord', (params, callback) => {
      expect(params.StreamName).toBe('coupons');
      expect(params.PartitionKey).toBe(couponEvent.coupon_id);

      const message = JSON.parse(params.Data);
      expect(message).toStrictEqual({
        event_id: couponEvent.event_id,
        event_type: couponEvent.event_type,
        coupon_id: couponEvent.coupon_id,
        title: couponEvent.title,
        description: couponEvent.description,
        coupon_code: couponEvent.coupon_code,
        start_date: couponEvent.start_date,
        end_date: couponEvent.end_date
      });

      callback(null, {});
    });

    const response = await handler({ body: JSON.stringify(couponEvent) }, null);
    const responseParsed = JSON.parse(response.body);

    expect(response.statusCode).toBe(200);
    expect(responseParsed).toStrictEqual({ status: 'success' });
  });

  test('Should accept the event passed directly on the request', async () => {
    AWSMock.mock('Kinesis', 'putRecord', (params, callback) => {
      callback(null, {});
    });

    const response = await handler({ coupon_id: 'abc123' }, null);

    expect(response.statusCode).toBe(200);
  });

  test('Should return 400 when coupon_id is missing', async () => {
    const response = await handler({ body: JSON.stringify({ title: 'no id' }) }, null);

    expect(response.statusCode).toBe(400);
  });

  test('Should return 400 when the request body is not valid JSON', async () => {
    const response = await handler({ body: 'not json' }, null);

    expect(response.statusCode).toBe(400);
  });

  test('Should return 500 when publishing fails', async () => {
    AWSMock.mock('Kinesis', 'putRecord', (params, callback) => {
      callback(new Error('stream unavailable'), null);
    });

    const response = await handler({ body: JSON.stringify({ coupon_id: 'abc123' }) }, null);

    expect(response.statusCode).toBe(500);
  });
});
