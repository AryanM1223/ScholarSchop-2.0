const path = require('path');
const fs = require('fs');
const { errorLogger } = require('../utils/logger'); 

console.log("yoo");


exports.multiFileUpload = async (req, res, next) => {
  try {
    if (!req.files || Object.keys(req.files).length === 0) {
      return res.status(400).json({ message: 'No files were uploaded.' });
    }
    
    const uploadsDir = path.join(__dirname, '../uploads');
    if (!fs.existsSync(uploadsDir)) {
      fs.mkdirSync(uploadsDir, { recursive: true });
    }
    
    const files = req.files.images ? 
      (Array.isArray(req.files.images) ? req.files.images : [req.files.images]) : 
      [];
      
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
      const uploadPath = path.join(uploadsDir, fileName);

      console.log(`Attempting to save file to: ${uploadPath}`);
      
      try {
        await file.mv(uploadPath);
        uploadedFiles.push(`/uploads/${fileName}`);
        console.log(`Successfully saved file to: ${uploadPath}`);
      } catch (uploadErr) {
        console.error(`Error moving file: ${uploadErr.message}`);
        errorLogger.error(`Error moving file: ${uploadErr.message}`);
 
        fs.writeFileSync(uploadPath, file.data);
        uploadedFiles.push(`/uploads/${fileName}`);
        console.log(`Successfully saved file using fs.writeFileSync to: ${uploadPath}`);
      }
    }

    req.uploadedFiles = uploadedFiles;
    next();
  } catch (err) {
    console.error('Error in multiFileUpload middleware:', err);
    errorLogger.error('Error uploading files:', err);
    return res.status(500).json({ message: err.message || 'Error uploading files' });
  }
};