import express from 'express'
import { verifyToken } from '../middleware/auth.js'
import rateLimit from '../middleware/rateLimit.js'
import LostItem from '../models/LostItem.js'
import Notification from '../models/Notification.js'
import logger from '../utils/logger.js'
import { handleError } from '../utils/errorHandler.js'

const router = express.Router()

// Apply rate limiting to all lost item routes
router.use(rateLimit)

// Create a new lost item (authenticated users only)
router.post('/', verifyToken, async (req, res, next) => {
  try {
    const { title, description, location, dateLost } = req.body
    if (!title || !description || !location) {
      return res.status(400).json({ message: 'Title, description and location are required' })
    }
    const newItem = new LostItem({
      title,
      description,
      location,
      dateLost,
      reportedBy: req.user.id,
      createdAt: new Date()
    })
    const savedItem = await newItem.save()

    // Optional: create a notification for admins or interested users
    try {
      await Notification.create({
        type: 'LOST_ITEM_REPORTED',
        referenceId: savedItem._id,
        message: `New lost item reported: ${title}`,
        createdAt: new Date()
      })
    } catch (notifErr) {
      logger.error('Failed to create notification for lost item', notifErr)
    }

    res.status(201).json(savedItem)
  } catch (err) {
    logger.error('Error creating lost item', err)
    next(handleError(err))
  }
})

// Retrieve all lost items (public)
router.get('/', async (req, res, next) => {
  try {
    const items = await LostItem.find().sort({ createdAt: -1 })
    res.json(items)
  } catch (err) {
    logger.error('Error fetching lost items', err)
    next(handleError(err))
  }
})

// Retrieve a specific lost item by ID (public)
router.get('/:id', async (req, res, next) => {
  try {
    const item = await LostItem.findById(req.params.id)
    if (!item) {
      return res.status(404).json({ message: 'Lost item not found' })
    }
    res.json(item)
  } catch (err) {
    logger.error('Error fetching lost item', err)
    next(handleError(err))
  }
})

// Update a lost item (only the reporter can update)
router.put('/:id', verifyToken, async (req, res, next) => {
  try {
    const item = await LostItem.findById(req.params.id)
    if (!item) {
      return res.status(404).json({ message: 'Lost item not found' })
    }
    if (item.reportedBy.toString() !== req.user.id) {
      return res.status(403).json({ message: 'You are not authorized to update this item' })
    }
    const updates = req.body
    Object.assign(item, updates, { updatedAt: new Date() })
    const updatedItem = await item.save()
    res.json(updatedItem)
  } catch (err) {
    logger.error('Error updating lost item', err)
    next(handleError(err))
  }
})

// Delete a lost item (only the reporter can delete)
router.delete('/:id', verifyToken, async (req, res, next) => {
  try {
    const item = await LostItem.findById(req.params.id)
    if (!item) {
      return res.status(404).json({ message: 'Lost item not found' })
    }
    if (item.reportedBy.toString() !== req.user.id) {
      return res.status(403).json({ message: 'You are not authorized to delete this item' })
    }
    await LostItem.deleteOne({ _id: req.params.id })
    res.status(204).send()
  } catch (err) {
    logger.error('Error deleting lost item', err)
    next(handleError(err))
  }
})

export default router
