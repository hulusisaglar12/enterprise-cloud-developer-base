const AWS = require('aws-sdk');

AWS.config.update({ accessKeyId: 'test', secretAccessKey: 'test', region: 'us-east-1' });

const { handler } = require('../index.js');

describe('Coupon import pre-signed url', () => {

  test('Should return a pre-signed url scoped to the requested filename', async () => {
    const filename = '319326de971100158f6fa0daeec978fba1f17e4b.json';

    const response = await handler({ body: JSON.stringify({ filename }) }, null);
    const responseParsed = JSON.parse(response.body);

    expect(response.statusCode).toBe(200);
    expect(responseParsed.status).toBe('success');
    expect(responseParsed.expiresIn).toBe(300);
    expect(responseParsed.url).toContain('coupons');
    expect(responseParsed.url).toContain(filename);
  });

  test('Should accept the filename passed directly on the event', async () => {
    const response = await handler({ filename: 'abc123.json' }, null);

    expect(response.statusCode).toBe(200);
  });

  test('Should return 400 when filename is missing', async () => {
    const response = await handler({ body: JSON.stringify({}) }, null);

    expect(response.statusCode).toBe(400);
  });

  test('Should return 400 when filename does not end with .json', async () => {
    const response = await handler({ body: JSON.stringify({ filename: 'abc123.txt' }) }, null);

    expect(response.statusCode).toBe(400);
  });

  test('Should return 400 when filename contains invalid characters', async () => {
    const response = await handler({ body: JSON.stringify({ filename: '../etc/passwd.json' }) }, null);

    expect(response.statusCode).toBe(400);
  });

  test('Should return 400 when the request body is not valid JSON', async () => {
    const response = await handler({ body: 'not json' }, null);

    expect(response.statusCode).toBe(400);
  });
});
