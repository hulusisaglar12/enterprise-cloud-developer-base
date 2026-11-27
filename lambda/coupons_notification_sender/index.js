const AWS = require('aws-sdk');

const TOPIC_NAME = 'coupons';

function buildSnsClient() {
  const options = {};
  if (process.env.LOCALSTACK_HOSTNAME) {
    options.endpoint = `http://${process.env.LOCALSTACK_HOSTNAME}:4566`;
  }
  return new AWS.SNS(options);
}

function extractEvent(event) {
  if (event && typeof event.body === 'string') {
    return JSON.parse(event.body);
  }
  return event;
}

function buildMessage(couponEvent) {
  return [
    'Dear customer,',
    '',
    'We are glad to inform you that a new coupon is available in our system:',
    `Coupon code: ${couponEvent.coupon_code}`,
    `Title: ${couponEvent.title}`,
    `Description: ${couponEvent.description}`,
    '',
    'Enjoy,',
    'Ideal Trip Team'
  ].join('\n');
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

  if (!couponEvent || !couponEvent.coupon_code || !couponEvent.title || !couponEvent.description) {
    return {
      statusCode: 400,
      body: JSON.stringify({ message: 'Missing coupon information' })
    };
  }

  const sns = buildSnsClient();
  const region = process.env.AWS_REGION || 'us-east-1';
  const topicArn = `arn:aws:sns:${region}:000000000000:${TOPIC_NAME}`;

  try {
    await sns.publish({
      TopicArn: topicArn,
      Subject: 'New coupon available',
      Message: buildMessage(couponEvent)
    }).promise();
  } catch (error) {
    return {
      statusCode: 500,
      body: JSON.stringify({ message: 'Failed to send notification' })
    };
  }

  return {
    statusCode: 200,
    body: JSON.stringify({
      status: 'success'
    })
  };
}
