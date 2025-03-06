const User = require("../models/userModel");
const Item = require("../models/itemModel");
const {activityLogger,errorLogger} = require("../utils/logger");

exports.getProfile = async(req,res) => {
    const user = req.user;
    const userId = user._id;
    

    try {
    
        const existingUser = await User.findByPk(userId);
        if(!existingUser){
            res.status(404).json({message:"User not found"});
        }
       
        res.status(200).json({
            sucess:true,
            data:existingUser,
        });

    } catch (error) {
        return res.status(500).json({message:"Internal Server Error"});
    }

    

    

}
