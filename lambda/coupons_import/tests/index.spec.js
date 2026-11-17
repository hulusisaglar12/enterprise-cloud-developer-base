const AWS = require('aws-sdk');
const AWSMock = require('aws-sdk-mock');

AWSMock.setSDKInstance(AWS);

const { handler } = require('../index.js');

describe('Coupon import', () => {

  afterEach(() => {
    AWSMock.restore('S3');
  });

  test('Should upload the coupon as JSON named after its coupon_id', async () => {
    const coupon = {
      coupon_id: '319326de971100158f6fa0daeec978fba1f17e4b',
      title: 'Save 20% on Fairmont hotels'
    };

    AWSMock.mock('S3', 'putObject', (params, callback) => {
      expect(params.Bucket).toBe('coupons');
      expect(params.Key).toBe('319326de971100158f6fa0daeec978fba1f17e4b.json');
      expect(params.ContentType).toBe('application/json');
      expect(JSON.parse(params.Body)).toStrictEqual(coupon);
      callback(null, {});
    });

    const response = await handler({ body: JSON.stringify(coupon) }, null);
    const responseParsed = JSON.parse(response.body);

    expect(response.statusCode).toBe(200);
    expect(responseParsed).toStrictEqual({ status: 'success' });
  });

  test('Should accept the coupon passed directly on the event', async () => {
    AWSMock.mock('S3', 'putObject', (params, callback) => {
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

  test('Should return 500 when the upload fails', async () => {
    AWSMock.mock('S3', 'putObject', (params, callback) => {
      callback(new Error('upload failed'), null);
    });

    const response = await handler({ body: JSON.stringify({ coupon_id: 'abc123' }) }, null);

    expect(response.statusCode).toBe(500);
  });
});
