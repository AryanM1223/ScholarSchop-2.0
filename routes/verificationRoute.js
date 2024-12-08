const multer = require('multer');
const storage = multer.memoryStorage();
const upload = multer({ storage });
const {uploadVerificationImage} = require('../controllers/verificationController');

router.post('/upload-verification', upload.single('file'), uploadVerificationImage);
