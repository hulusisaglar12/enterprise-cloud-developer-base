#!/bin/bash

function fail() {
  echo $2
  exit 1
}

echo "Adding deny-delete-without-MFA policy to the coupons bucket"
awslocal s3api put-bucket-policy \
  --bucket "coupons" \
  --policy file://scripts/coupons_bucket_policy.json
[ $? == 0 ] || fail 1 "Failed to add bucket policy"

echo "Bucket policy added to coupons bucket successfully"
