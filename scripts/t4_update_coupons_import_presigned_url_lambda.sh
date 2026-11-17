#!/bin/bash

API_NAME="coupons"
REGION="us-east-1"
STAGE="local"
ROLE_ARN="arn:aws:iam::000000000000:role/coupons_lambda_role"

function fail() {
  echo $2
  exit 1
}

echo "Installing production dependencies for coupons_import_presigned_url"
PROJECT_DIR=$(pwd)
cd ./lambda/coupons_import_presigned_url
npm install --omit=dev
[ $? == 0 ] || fail 1 "Failed to install dependencies"

echo "Creating deployment package for coupons_import_presigned_url function"
rm -f "${PROJECT_DIR}/coupons_import_presigned_url.zip"
zip -r "${PROJECT_DIR}/coupons_import_presigned_url.zip" index.js package.json node_modules
cd "$PROJECT_DIR"
[ $? == 0 ] || fail 2 "Failed to create deployment package"

echo "Checking for an existing coupons_import_presigned_url function"
EXISTING_FUNCTION=$(awslocal lambda list-functions --region ${REGION} --query "Functions[?FunctionName==\`coupons_import_presigned_url\`].FunctionName" --output text)
[ $? == 0 ] || fail 3 "Failed to check for existing function"

if [ -z "$EXISTING_FUNCTION" ]; then
  echo "Creating coupons_import_presigned_url function"
  awslocal lambda create-function \
      --function-name "coupons_import_presigned_url" \
      --runtime "nodejs14.x" \
      --zip-file fileb://coupons_import_presigned_url.zip \
      --handler "index.handler" \
      --role "${ROLE_ARN}"
  [ $? == 0 ] || fail 4 "Failed to create function"
else
  echo "Updating coupons_import_presigned_url function code"
  awslocal lambda update-function-code \
      --function-name "coupons_import_presigned_url" \
      --zip-file fileb://coupons_import_presigned_url.zip
  [ $? == 0 ] || fail 4 "Failed to update function code"

  echo "Updating coupons_import_presigned_url function role"
  awslocal lambda update-function-configuration \
      --function-name "coupons_import_presigned_url" \
      --role "${ROLE_ARN}"
  [ $? == 0 ] || fail 5 "Failed to update function role"
fi
echo "coupons_import_presigned_url function deployed successfully"

echo "Retrieving Api id"
API_ID=$(awslocal apigateway get-rest-apis --region ${REGION} --query "items[?name==\`${API_NAME}\`].id" --output text)
[ $? == 0 ] || fail 6 "Failed to retrieve Api id"

if [ -z "$API_ID" ]; then
  echo "Creating REST API"
  awslocal apigateway create-rest-api \
    --region ${REGION} \
    --name "${API_NAME}" \
    --binary-media-types '*/*'
  [ $? == 0 ] || fail 7 "Failed to create Api"

  API_ID=$(awslocal apigateway get-rest-apis --region ${REGION} --query "items[?name==\`${API_NAME}\`].id" --output text)
  [ $? == 0 ] || fail 6 "Failed to retrieve Api id"
fi
echo "Api id ${API_ID}"

echo "Retrieving root resource id"
ROOT_RESOURCE_ID=$(awslocal apigateway get-resources --rest-api-id ${API_ID} --query 'items[?path==`/`].id' --output text --region ${REGION})
[ $? == 0 ] || fail 8 "Failed to retrieve root resource id"

echo "Checking for existing /coupons resource"
COUPONS_RESOURCE_ID=$(awslocal apigateway get-resources --region ${REGION} --rest-api-id ${API_ID} --query 'items[?path==`/coupons`].id' --output text)
[ $? == 0 ] || fail 9 "Failed to check for /coupons resource"

if [ -z "$COUPONS_RESOURCE_ID" ]; then
  echo "Creating /coupons resource"
  awslocal apigateway create-resource \
      --region ${REGION} \
      --rest-api-id ${API_ID} \
      --parent-id ${ROOT_RESOURCE_ID} \
      --path-part "coupons"
  [ $? == 0 ] || fail 10 "Failed to create /coupons resource"

  COUPONS_RESOURCE_ID=$(awslocal apigateway get-resources --region ${REGION} --rest-api-id ${API_ID} --query 'items[?path==`/coupons`].id' --output text)
  [ $? == 0 ] || fail 9 "Failed to retrieve /coupons resource id"
fi
echo "/coupons resource id ${COUPONS_RESOURCE_ID}"

echo "Checking for existing /coupons/import_presigned_url resource"
COUPONS_IMPORT_PRESIGNED_URL_RESOURCE_ID=$(awslocal apigateway get-resources --region ${REGION} --rest-api-id ${API_ID} --query 'items[?path==`/coupons/import_presigned_url`].id' --output text)
[ $? == 0 ] || fail 11 "Failed to check for /coupons/import_presigned_url resource"

if [ -z "$COUPONS_IMPORT_PRESIGNED_URL_RESOURCE_ID" ]; then
  echo "Creating /coupons/import_presigned_url resource"
  awslocal apigateway create-resource \
      --region ${REGION} \
      --rest-api-id ${API_ID} \
      --parent-id ${COUPONS_RESOURCE_ID} \
      --path-part "import_presigned_url"
  [ $? == 0 ] || fail 12 "Failed to create /coupons/import_presigned_url resource"

  COUPONS_IMPORT_PRESIGNED_URL_RESOURCE_ID=$(awslocal apigateway get-resources --region ${REGION} --rest-api-id ${API_ID} --query 'items[?path==`/coupons/import_presigned_url`].id' --output text)
  [ $? == 0 ] || fail 11 "Failed to retrieve /coupons/import_presigned_url resource id"
fi
echo "/coupons/import_presigned_url resource id ${COUPONS_IMPORT_PRESIGNED_URL_RESOURCE_ID}"

echo "Checking for existing POST method on /coupons/import_presigned_url"
awslocal apigateway get-method \
    --region ${REGION} \
    --rest-api-id ${API_ID} \
    --resource-id ${COUPONS_IMPORT_PRESIGNED_URL_RESOURCE_ID} \
    --http-method POST > /dev/null 2>&1

if [ $? -ne 0 ]; then
  echo "Creating POST method on /coupons/import_presigned_url"
  awslocal apigateway put-method \
      --region ${REGION} \
      --rest-api-id ${API_ID} \
      --resource-id ${COUPONS_IMPORT_PRESIGNED_URL_RESOURCE_ID} \
      --http-method POST \
      --authorization-type "NONE"
  [ $? == 0 ] || fail 13 "Failed to create POST method"
fi

echo "Retrieving coupons_import_presigned_url lambda Arn"
COUPONS_IMPORT_PRESIGNED_URL_LAMBDA_ARN=$(awslocal lambda list-functions --region ${REGION} --query "Functions[?FunctionName==\`coupons_import_presigned_url\`].FunctionArn" --output text)
[ $? == 0 ] || fail 14 "Failed to retrieve lambda ARN"

echo "Creating integration for coupons_import_presigned_url"
awslocal apigateway put-integration \
    --region ${REGION} \
    --rest-api-id ${API_ID} \
    --resource-id ${COUPONS_IMPORT_PRESIGNED_URL_RESOURCE_ID} \
    --http-method POST \
    --type AWS_PROXY \
    --integration-http-method POST \
    --uri arn:aws:apigateway:${REGION}:lambda:path/2015-03-31/functions/${COUPONS_IMPORT_PRESIGNED_URL_LAMBDA_ARN}/invocations \
    --passthrough-behavior WHEN_NO_MATCH
[ $? == 0 ] || fail 15 "Failed to create integration"

echo "Creating deployment"
awslocal apigateway create-deployment \
    --region ${REGION} \
    --rest-api-id ${API_ID} \
    --stage-name ${STAGE}
[ $? == 0 ] || fail 16 "Failed to create deployment"

echo "POST /coupons/import_presigned_url endpoint deployed successfully"
