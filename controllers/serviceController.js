const User = require('../models/userModel');
const Service = require('../models/serviceModel');
const ErrorHandler = require('../utils/errorHandler');  
const { errorLogger } = require('../utils/logger');

exports.addService = async (req,res)=>{
    try{
        const userId = req.user.id;
        const user = await User.findByPk(userId);

        if(!user || !user.isVerified  ){
            return res.status(403).json({message : "Not Authorized to add service"});
        }

        const { title, description,price,category} = req.body;

        const newService = await Service.create({
            title,
            description,
            price,
            category,
            userId
        });

        res.status(201).json({
            success: true,
            data: newService
        });

    }catch(error){
        errorLogger.error("Error adding service:", error);
        return res.status(500).json({message: "Internal Server Error"});
    }
};


exports.getServiceDetails = async (req,res,next) => {
    try {
        const serviceId = parseInt(req.params['serviceId']);
        const service = await Service.findByPk(serviceId);
        
        if(!service){
            return next( new ErrorHandler('Service not found', 404));   
        }

        res.status(200).json({
            success: true,
            data: service
        });

    } catch (error) {
        next(new ErrorHandler(error.message, 500));
    }
}

exports.getAllServices = async (req,res,next)=>{
    try {
        const services = await Service.findAll();

        res.status(200).json({
            success: true,
            data: services
        });

    } catch (error) {
        next(new ErrorHandler(error.message, 500));
    }
}

exports.deleteService = async (req,res,next) =>{
    try {
        const serviceId = parseInt(req.params['serviceId']);
        const service = await Service.findByPk(serviceId);

        if(!service){
            return next(new ErrorHandler('Service not found',404));
        }

        await service.destroy();

        res.status(200).json({
            success: true,
            message: "Service Deleted successfully"
        });
        
    } catch (error) {
        next(new ErrorHandler(error.message,500));
    }
}
