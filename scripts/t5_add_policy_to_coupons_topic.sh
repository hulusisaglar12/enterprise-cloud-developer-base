#!/bin/bash

REGION="us-east-1"

function fail() {
  echo $2
  exit 1
}

echo "Retrieving coupons topic Arn"
TOPIC_ARN=$(awslocal sns list-topics --region ${REGION} --query 'Topics[?ends_with(TopicArn, `:coupons`)].TopicArn' --output text)
[ $? == 0 ] || fail 1 "Failed to retrieve coupons topic Arn"
echo "coupons topic Arn ${TOPIC_ARN}"

echo "Adding policy to the coupons topic"
awslocal sns set-topic-attributes \
  --region ${REGION} \
  --topic-arn ${TOPIC_ARN} \
  --attribute-name Policy \
  --attribute-value file://scripts/coupons_topic_policy.json
[ $? == 0 ] || fail 2 "Failed to add policy to coupons topic"

echo "Policy added to coupons topic successfully"
