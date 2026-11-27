const AWS = require('aws-sdk');

const STREAM_NAME = 'coupons';

function buildKinesisClient() {
  const options = {};
  if (process.env.LOCALSTACK_HOSTNAME) {
    options.endpoint = `http://${process.env.LOCALSTACK_HOSTNAME}:4566`;
  }
  return new AWS.Kinesis(options);
}

function extractEvent(event) {
  if (event && typeof event.body === 'string') {
    return JSON.parse(event.body);
  }
  return event;
}

exports.handler = async function(event, context) {
  let couponEvent;

  try {
    couponEvent = extractEvent(event);
  } catch (error) {
    return {
      statusCode: 400,
      body: JSON.stringify({ message: 'Invalid request body' })
    };
  }

  if (!couponEvent || !couponEvent.coupon_id) {
    return {
      statusCode: 400,
      body: JSON.stringify({ message: 'Missing coupon_id' })
    };
  }

  const message = {
    event_id: couponEvent.event_id,
    event_type: couponEvent.event_type,
    coupon_id: couponEvent.coupon_id,
    title: couponEvent.title,
    description: couponEvent.description,
    coupon_code: couponEvent.coupon_code,
    start_date: couponEvent.start_date,
    end_date: couponEvent.end_date
  };

  const kinesis = buildKinesisClient();

  try {
    await kinesis.putRecord({
      StreamName: STREAM_NAME,
      Data: JSON.stringify(message),
      PartitionKey: couponEvent.coupon_id
    }).promise();
  } catch (error) {
    return {
      statusCode: 500,
      body: JSON.stringify({ message: 'Failed to publish event' })
    };
  }

  return {
    statusCode: 200,
    body: JSON.stringify({
      status: 'success'
    })
  };
}
