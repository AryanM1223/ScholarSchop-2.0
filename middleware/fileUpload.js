const path = require('path');
const { errorLogger } = require('../utils/logger'); 

exports.multiFileUpload = async (req, res, next) => {
  try {
    if (!req.files || Object.keys(req.files).length === 0) {
      return res.status(400).json({ message: 'No files were uploaded.' });
    }

    
    const files = Array.isArray(req.files.images) ? req.files.images : [req.files.images];
    if (files.length === 0) {
      return res.status(400).json({ message: 'At least one image is required.' });
    }

 
    const uploadedFiles = [];

  
    for (const file of files) {
     
      if (!file.mimetype.match(/image\/(jpeg|jpg|png)/)) {
        throw new Error('Only JPEG, JPG, and PNG images are allowed!');
      }

      const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
      const fileExtension = path.extname(file.name);
      const fileName = `${path.basename(file.name, fileExtension)}-${uniqueSuffix}${fileExtension}`;
      const uploadPath = path.join(__dirname, '../uploads', fileName);

      await file.mv(uploadPath);
      uploadedFiles.push(`/uploads/${fileName}`);
    }

   
    req.uploadedFiles = uploadedFiles;

    next();
  } catch (err) {
    errorLogger.error('Error uploading files:', err);
    return res.status(500).json({ message: err.message || 'Error uploading files' });
  }
};