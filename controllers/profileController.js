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
                {
                    userId: userId,
                    isAvailable: true
                } 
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

exports.updateProfilePicture = async(req,res) => {
    const { userId } = req.params;
    
    try {
        if (!req.file) {
            return res.status(400).json({message: "No profile picture uploaded"});
        }

        const existingUser = await User.findByPk(userId);
        if(!existingUser){
            return res.status(404).json({message:"User not found"});
        }

        // Optional: Add authorization check to ensure user can only update their own profile
        if (req.user.id !== parseInt(userId)) {
            return res.status(403).json({message: "Unauthorized to update this profile"});
        }

        existingUser.profilePicUrl = req.file.path;
        await existingUser.save();

        activityLogger.info(`Profile picture updated for user: ${userId}`);
        
        return res.status(200).json({
            success: true,
            message: "Profile picture updated successfully",
            profilePicUrl: req.file.path
        });

    } catch (error) {
        errorLogger.error("Error updating profile picture", error);
        return res.status(500).json({message:"Internal Server Error"});
    }
}
