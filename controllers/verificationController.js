const s3 = require('../utils/s3');
const { v4: uuidv4 } = require('uuid');
const dotenv = require("dotenv");
dotenv.config({ path: "../config/config.env" });

exports.uploadVerificationImage = async (req, res) => {
  const { file } = req; 

  if (!file) {
    return res.status(400).json({ message: 'No file uploaded' });
  }

  const fileKey = `verification-images/${uuidv4()}_${file.originalname}`;
  const params = {
    Bucket: process.env.AWS_S3_BUCKET_NAME,
    Key: fileKey,
    Body: file.buffer,
    ContentType: file.mimetype
  };

  try {
    const data = await s3.upload(params).promise();
    res.status(200).json({ message: 'File uploaded successfully', url: data.Location });
  } catch (error) {
    res.status(500).json({ message: 'Error uploading file', error: error.message });
  }
};
