const AWS = require('aws-sdk');

const BUCKET_NAME = 'coupons';

function buildS3Client() {
  const options = {};
  if (process.env.LOCALSTACK_HOSTNAME) {
    options.endpoint = `http://${process.env.LOCALSTACK_HOSTNAME}:4566`;
    options.s3ForcePathStyle = true;
  }
  return new AWS.S3(options);
}

function extractCoupon(event) {
  if (event && typeof event.body === 'string') {
    return JSON.parse(event.body);
  }
  return event;
}

exports.handler = async function(event, context) {
  let coupon;

  try {
    coupon = extractCoupon(event);
  } catch (error) {
    return {
      statusCode: 400,
      body: JSON.stringify({ message: 'Invalid request body' })
    };
  }

  if (!coupon || !coupon.coupon_id) {
    return {
      statusCode: 400,
      body: JSON.stringify({ message: 'Missing coupon_id' })
    };
  }

  const s3 = buildS3Client();

  try {
    await s3.putObject({
      Bucket: BUCKET_NAME,
      Key: `${coupon.coupon_id}.json`,
      Body: JSON.stringify(coupon),
      ContentType: 'application/json'
    }).promise();
  } catch (error) {
    return {
      statusCode: 500,
      body: JSON.stringify({ message: 'Failed to import coupon' })
    };
  }

  return {
    statusCode: 200,
    body: JSON.stringify({
      status: 'success'
    })
  };
}
