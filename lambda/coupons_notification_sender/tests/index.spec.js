const AWS = require('aws-sdk');
const AWSMock = require('aws-sdk-mock');

AWSMock.setSDKInstance(AWS);

const { handler } = require('../index.js');

describe('Coupon notification sender', () => {

  afterEach(() => {
    AWSMock.restore('SNS');
  });

  test('Should publish a notification with the coupon information', async () => {
    const couponEvent = {
      event_id: '87dff2de32be4d0f51257b5b5074754241fb9055',
      event_type: 'coupon_created',
      coupon_id: '319326de971100158f6fa0daeec978fba1f17e4b',
      title: 'Save 20% on Fairmont hotels',
      description: 'Save 20% on Fairmont hotels when you book your stay through December 2022',
      coupon_code: 'SAVE20',
      start_date: '1669852800',
      end_date: '1672444800'
    };

    AWSMock.mock('SNS', 'publish', (params, callback) => {
      expect(params.TopicArn).toContain(':coupons');
      expect(params.Message).toContain('Coupon code: SAVE20');
      expect(params.Message).toContain('Title: Save 20% on Fairmont hotels');
      expect(params.Message).toContain('Description: Save 20% on Fairmont hotels when you book your stay through December 2022');
      callback(null, { MessageId: 'test-message-id' });
    });

    const response = await handler({ body: JSON.stringify(couponEvent) }, null);
    const responseParsed = JSON.parse(response.body);

    expect(response.statusCode).toBe(200);
    expect(responseParsed).toStrictEqual({ status: 'success' });
  });

  test('Should accept the event passed directly on the request', async () => {
    AWSMock.mock('SNS', 'publish', (params, callback) => {
      callback(null, { MessageId: 'test-message-id' });
    });

    const response = await handler({
      coupon_code: 'SAVE20',
      title: 'Save 20%',
      description: 'A great deal'
    }, null);

    expect(response.statusCode).toBe(200);
  });

  test('Should return 400 when coupon information is missing', async () => {
    const response = await handler({ body: JSON.stringify({ coupon_code: 'SAVE20' }) }, null);

    expect(response.statusCode).toBe(400);
  });

  test('Should return 400 when the request body is not valid JSON', async () => {
    const response = await handler({ body: 'not json' }, null);

    expect(response.statusCode).toBe(400);
  });

  test('Should return 500 when publishing fails', async () => {
    AWSMock.mock('SNS', 'publish', (params, callback) => {
      callback(new Error('topic unavailable'), null);
    });

    const response = await handler({
      body: JSON.stringify({ coupon_code: 'SAVE20', title: 'Save 20%', description: 'A great deal' })
    }, null);

    expect(response.statusCode).toBe(500);
  });
});
