import fs from 'fs';
import path from 'path';
import { S3Client, GetObjectCommand, PutObjectCommand } from '@aws-sdk/client-s3';

const USE_S3 = Boolean(process.env.S3_BUCKET_NAME);

function s3Client() {
  return new S3Client({ region: process.env.S3_REGION || 'us-east-1' });
}

async function readFromS3() {
  const { Body } = await s3Client().send(
    new GetObjectCommand({ Bucket: process.env.S3_BUCKET_NAME, Key: 'db.json' })
  );
  return JSON.parse(await Body.transformToString());
}

async function writeToS3(data) {
  await s3Client().send(
    new PutObjectCommand({
      Bucket: process.env.S3_BUCKET_NAME,
      Key: 'db.json',
      Body: JSON.stringify(data, null, 4),
      ContentType: 'application/json',
    })
  );
}

function readFromFile() {
  return JSON.parse(fs.readFileSync(path.join(process.cwd(), 'db.json'), 'utf-8'));
}

function writeToFile(data) {
  fs.writeFileSync(path.join(process.cwd(), 'db.json'), JSON.stringify(data, null, 4), 'utf-8');
}

export async function readDb() {
  return USE_S3 ? readFromS3() : readFromFile();
}

export async function writeDb(data) {
  return USE_S3 ? writeToS3(data) : writeToFile(data);
}
