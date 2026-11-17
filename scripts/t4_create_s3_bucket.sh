#!/bin/bash

REGION="us-east-1"

function fail() {
  echo $2
  exit 1
}

echo "Creating coupons S3 bucket"
awslocal s3api create-bucket \
  --bucket "coupons" \
  --acl private \
  --region ${REGION}
[ $? == 0 ] || fail 1 "Failed to create coupons bucket"

echo "Blocking public access on the coupons bucket"
awslocal s3api put-public-access-block \
  --bucket "coupons" \
  --public-access-block-configuration BlockPublicAcls=true,IgnorePublicAcls=true,BlockPublicPolicy=true,RestrictPublicBuckets=true
[ $? == 0 ] || fail 2 "Failed to block public access on the coupons bucket"

echo "coupons bucket created successfully"
