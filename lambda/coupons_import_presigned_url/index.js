const AWS = require('aws-sdk');

const BUCKET_NAME = 'coupons';
const URL_EXPIRES_IN_SECONDS = 300;
const VALID_FILENAME = /^[a-zA-Z0-9_-]+\.json$/;

function buildS3Client() {
  const options = { signatureVersion: 'v4' };
  if (process.env.LOCALSTACK_HOSTNAME) {
    // The signed URL must use an endpoint the consumer can actually reach,
    // not the Lambda's internal container address, since the host is part
    // of what gets signed.
    options.endpoint = 'http://localhost:4566';
    options.s3ForcePathStyle = true;
  }
  return new AWS.S3(options);
}

function extractFilename(event) {
  if (event && typeof event.body === 'string') {
    const parsed = JSON.parse(event.body);
    return parsed.filename;
  }
  return event && event.filename;
}

exports.handler = async function(event, context) {
  let filename;

  try {
    filename = extractFilename(event);
  } catch (error) {
    return {
      statusCode: 400,
      body: JSON.stringify({ message: 'Invalid request body' })
    };
  }

  if (!filename || !VALID_FILENAME.test(filename)) {
    return {
      statusCode: 400,
      body: JSON.stringify({ message: 'Missing or invalid filename' })
    };
  }

  const s3 = buildS3Client();

  const url = await s3.getSignedUrlPromise('putObject', {
    Bucket: BUCKET_NAME,
    Key: filename,
    ContentType: 'application/json',
    Expires: URL_EXPIRES_IN_SECONDS
  });

  return {
    statusCode: 200,
    body: JSON.stringify({
      status: 'success',
      url,
      expiresIn: URL_EXPIRES_IN_SECONDS
    })
  };
}
