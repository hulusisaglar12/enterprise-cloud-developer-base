#!/bin/bash

function fail() {
  echo $2
  exit 1
}

echo "Creating coupons Kinesis stream"
awslocal kinesis create-stream \
  --stream-name "coupons" \
  --shard-count 5
[ $? == 0 ] || fail 1 "Failed to create coupons stream"

echo "Waiting for coupons stream to become active"
awslocal kinesis wait stream-exists --stream-name "coupons"
[ $? == 0 ] || fail 2 "Stream did not become active"

echo "coupons stream created successfully"
