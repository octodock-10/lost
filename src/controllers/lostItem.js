import LostItem from '../models/LostItem.js';
import Notification from '../models/Notification.js';
import logger from '../utils/logger.js';
import { Types } from 'mongoose';

/**
 * Get a paginated list of all lost items.
 * Query params:
 *   - page (default 1)
 *   - limit (default 20)
 */
export const getAllLostItems = async (req, res, next) => {
  try {
    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.max(parseInt(req.query.limit, 10) || 20, 1);
    const skip = (page - 1) * limit;

    const [items, total] = await Promise.all([
      LostItem.find({})
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean()
        .exec(),
      LostItem.countDocuments({}).exec()
    ]);

    res.status(200).json({
      success: true,
      data: items,
      meta: {
        total,
        page,
        limit,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (err) {
    logger.error('Error fetching lost items', err);
    next(err);
  }
};

/**
 * Get a single lost item by its ID.
 */
export const getLostItemById = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: 'Invalid item ID' });
    }
    const item = await LostItem.findById(id).lean().exec();
    if (!item) {
      return res.status(404).json({ success: false, message: 'Lost item not found' });
    }
    res.status(200).json({ success: true, data: item });
  } catch (err) {
    logger.error('Error fetching lost item by id', err);
    next(err);
  }
};

/**
 * Create a new lost item report.
 * Expected body: { title, description, location, dateLost, images? }
 * The authenticated user ID is taken from req.user.id.
 */
export const createLostItem = async (req, res, next) => {
  try {
    const { title, description, location, dateLost, images } = req.body;
    if (!title || !description || !location || !dateLost) {
      return res.status(400).json({ success: false, message: 'Missing required fields' });
    }
    const userId = req.user && req.user.id;
    if (!userId) {
      return res.status(401).json({ success: false, message: 'Unauthorized' });
    }

    const newItem = new LostItem({
      title,
      description,
      location,
      dateLost,
      images: images || [],
      reportedBy: userId
    });
    const savedItem = await newItem.save();

    // Create a notification for admins (role: 'admin')
    const adminNotification = new Notification({
      type: 'LOST_ITEM_REPORTED',
      message: `New lost item reported: ${title}`,
      referenceId: savedItem._id,
      recipients: [], // empty means broadcast to all admins via client logic
      createdAt: new Date()
    });
    await adminNotification.save();

    res.status(201).json({ success: true, data: savedItem });
  } catch (err) {
    logger.error('Error creating lost item', err);
    next(err);
  }
};

/**
 * Update an existing lost item.
 * Only the original reporter or an admin may update.
 */
export const updateLostItem = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: 'Invalid item ID' });
    }
    const updates = req.body;
    const userId = req.user && req.user.id;
    const userRole = req.user && req.user.role;

    const item = await LostItem.findById(id).exec();
    if (!item) {
      return res.status(404).json({ success: false, message: 'Lost item not found' });
    }
    if (item.reportedBy.toString() !== userId && userRole !== 'admin') {
      return res.status(403).json({ success: false, message: 'Forbidden' });
    }

    Object.assign(item, updates, { updatedAt: new Date() });
    const savedItem = await item.save();
    res.status(200).json({ success: true, data: savedItem });
  } catch (err) {
    logger.error('Error updating lost item', err);
    next(err);
  }
};

/**
 * Delete a lost item.
 * Only the original reporter or an admin may delete.
 */
export const deleteLostItem = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: 'Invalid item ID' });
    }
    const userId = req.user && req.user.id;
    const userRole = req.user && req.user.role;

    const item = await LostItem.findById(id).exec();
    if (!item) {
      return res.status(404).json({ success: false, message: 'Lost item not found' });
    }
    if (item.reportedBy.toString() !== userId && userRole !== 'admin') {
      return res.status(403).json({ success: false, message: 'Forbidden' });
    }

    await LostItem.deleteOne({ _id: id }).exec();
    res.status(200).json({ success: true, message: 'Lost item removed' });
  } catch (err) {
    logger.error('Error deleting lost item', err);
    next(err);
  }
};
