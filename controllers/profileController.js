const User = require("../models/userModel");
const Item = require("../models/itemModel");
const {activityLogger,errorLogger} = require("../utils/logger");

exports.getProfile = async(req,res) => {
    const user = req.user;
    const userId = user.id;
    

    try {
    
        const existingUser = await User.findByPk(userId);
        if(!existingUser){
           return res.status(404).json({message:"User not found"});
        }

        const profile = {
            userName:existingUser.userName,
            email:existingUser.email,
            phoneNumber:existingUser.phoneNumber,
            profilePicUrl:existingUser.profilePicUrl,


        }
        
       const items = await Item.findAll({
        where:
                {userId:userId}
       });
       return  res.status(200).json({
            success:true,
            data:{profile,items}
        });

    } catch (error) {
        errorLogger.error("An error has occured",error)
        return res.status(500).json({message:"Internal Server Error"});
    }

    

    

}
