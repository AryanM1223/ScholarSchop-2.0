const { where } = require('sequelize');
const User = require('../models/userModel');

// Create User
exports.createUser = async (req, res) => {
  const { username, email, clgYear, password } = req.body;

  
  if (!username || !email || !clgYear || !password) {
    return res.status(400).json({ message: 'Please fill out all fields' });
  }

  try {
    
    const existingUser = await User.findOne({ where: { email: email } });
    if (existingUser) {
      return res.status(409).json({ message: 'User already exists' });
    }

    
    const user = await User.create({
      username,
      email,
      password, 
      clgYear
    });

    
    return res.status(201).json({
      message: 'User created successfully',
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        clgYear: user.clgYear
      }
    });
  } catch (error) {
   
    return res.status(500).json({ message: 'Error creating user', error: error.message });
  }
};

// User Login
exports.userLogin = async(req,res) => {
 const {email,password} = req.body;
 if(!email || !password){
    res.status(400).json({message:'Please fill out the fields'});
    try {
        const user = await User.findOne({where:{email:email}});
        if(!user){
            res.status(404).json({message:'User not found!PLease signup first'});
        }

        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) {
            return res.status(401).send({ message: 'Authentication failed. Wrong password.' });
        }
        const token = jwt.sign({id:user.id},process.env.JWT_SECRET,{
            expiresIn:865400
        });
        res.status(200).json({
            message:'Login Sucessful!',
            token:token
        });
    } catch (error) {
        res.status(500).json({message:'An error occured',error:error.message});
    }
 }
};

// Logout user
exports.logoutUser = async (req, res, next) => {
  const user = req.user.username;
  activityLogger.info(`${user} logged out`);
  res.clearCookie("token");
  req.session.destroy(() => {
    activityLogger.info("session destroyed successfully");
  });
  res.end();
};