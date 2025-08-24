const multer = require("multer");
const {CloudinaryStorage} = require("multer-storage-cloudinary");
const cloudinary = require("./cloudinary");

const storage = new CloudinaryStorage({
    cloudinary: cloudinary,
    params:{
        folder: "ScholarShop",
        allowed_formats: ['jpg', 'jpeg', 'png'],
        transformation: [{ width: 500, height: 500, crop: 'limit' }],
    }
})

const parser = multer({
	storage: storage,
	limits: {fileSize: 10*1024*1024},
});

const profileStorage = new CloudinaryStorage({
    cloudinary: cloudinary,
    params:{
        folder: "ScholarShop/profiles",
        allowed_formats: ['jpg', 'jpeg', 'png'],
        transformation: [{ width: 300, height: 300, crop: 'fill', gravity: 'face' }],
    }
})

const profileParser = multer({
	storage: profileStorage,
	limits: {fileSize: 10*1024*1024},
});

module.exports = parser;
module.exports.profileParser = profileParser;
