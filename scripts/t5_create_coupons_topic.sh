#!/bin/bash

REGION="us-east-1"

function fail() {
  echo $2
  exit 1
}

echo "Creating coupons SNS topic"
awslocal sns create-topic --name "coupons" --region ${REGION}
[ $? == 0 ] || fail 1 "Failed to create coupons topic"

echo "Retrieving coupons topic Arn"
TOPIC_ARN=$(awslocal sns list-topics --region ${REGION} --query 'Topics[?ends_with(TopicArn, `:coupons`)].TopicArn' --output text)
[ $? == 0 ] || fail 2 "Failed to retrieve coupons topic Arn"
echo "coupons topic Arn ${TOPIC_ARN}"

echo "Adding HTTP subscription to the coupons topic"
awslocal sns subscribe \
  --region ${REGION} \
  --topic-arn ${TOPIC_ARN} \
  --protocol http \
  --notification-endpoint "http://example.com/coupons-notifications"
[ $? == 0 ] || fail 3 "Failed to add HTTP subscription"

echo "coupons topic created successfully"
