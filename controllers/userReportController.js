const UserReport = require('../models/userReportModel');
const User = require('../models/userModel');
const Item = require('../models/itemModel');
const { errorLogger, activityLogger } = require("../utils/logger");
const { Sequelize, Op } = require('sequelize');

exports.reportUser = async (req, res) => {
    try {
        const reporterId = req.user.id;
        const reporter = await User.findByPk(reporterId);
        
        if (!reporter) {
            return res.status(404).json({ message: "Reporter not found" });
        }

        const { reportedUserId } = req.params;
        const reportedUser = await User.findByPk(reportedUserId);
        
        if (!reportedUser) {
            return res.status(404).json({ message: "Reported user not found" });
        }

        if (reportedUserId == reporterId) {
            return res.status(400).json({ message: "Cannot report yourself" });
        }

        // Check if user has already reported this user
        const existingReport = await UserReport.findOne({
            where: {
                reporterId: reporterId,
                reportedUserId: reportedUserId
            }
        });

        if (existingReport) {
            return res.status(409).json({ message: "You have already reported this user" });
        }

        const { complaint, type, itemId, roomId } = req.body;

        const newReport = await UserReport.create({
            reporterId,
            reportedUserId,
            complaint,
            type: type || 'other',
            itemId: itemId || null,
            roomId: roomId || null
        });

        activityLogger.info(`User ${reporterId} reported user ${reportedUserId}. Report ID: ${newReport.id}`);

        return res.status(201).json({
            success: true,
            message: "User reported successfully",
            data: newReport
        });

    } catch (error) {
        errorLogger.error("Error reporting user:", error);
        res.status(500).json({ message: "Internal Server Error" });
    }
};

exports.getUserReports = async (req, res) => {
    try {
        const userId = req.user.id;
        
        const reports = await UserReport.findAll({
            where: { reporterId: userId },
            include: [
                {
                    model: User,
                    as: 'reportedUser',
                    attributes: ['id', 'userName', 'email']
                }
            ],
            order: [['createdAt', 'DESC']]
        });

        return res.status(200).json({
            success: true,
            data: reports
        });

    } catch (error) {
        errorLogger.error("Error fetching user reports:", error);
        res.status(500).json({ message: "Internal Server Error" });
    }
};
