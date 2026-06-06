const express = require('express');
const router = express.Router();
const { body } = require('express-validator');
const {
  getAttendanceSecuritySettings,
  updateAttendanceSecuritySettings,
  testLocation,
  geocodeAddress
} = require('../controllers/settingsController');
const { protect, admin } = require('../middleware/auth');
const validate = require('../middleware/validation');

/**
 * @swagger
 * /api/settings/attendance-security:
 *   get:
 *     summary: Get attendance security settings
 *     tags: [Settings]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Current attendance security settings
 */
router.get('/attendance-security', protect, admin, getAttendanceSecuritySettings);

/**
 * @swagger
 * /api/settings/attendance-security:
 *   put:
 *     summary: Update attendance security settings
 *     tags: [Settings]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               officeLocation:
 *                 type: object
 *                 properties:
 *                   latitude:
 *                     type: number
 *                   longitude:
 *                     type: number
 *                   radiusInMeters:
 *                     type: number
 *                   address:
 *                     type: string
 *     responses:
 *       200:
 *         description: Settings updated successfully
 */
router.put('/attendance-security', protect, admin, [
  body('officeLocation.latitude').optional().isFloat({ min: -90, max: 90 }).withMessage('Invalid latitude'),
  body('officeLocation.longitude').optional().isFloat({ min: -180, max: 180 }).withMessage('Invalid longitude'),
  body('officeLocation.radiusInMeters').optional().isInt({ min: 10, max: 1000 }).withMessage('Radius must be between 10 and 1000 meters'),
  body('securityMode').optional().isIn(['lenient', 'strict']).withMessage('Invalid security mode'),
  validate
], updateAttendanceSecuritySettings);

/**
 * @swagger
 * /api/settings/test-location:
 *   post:
 *     summary: Test if a location is within office range
 *     tags: [Settings]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               latitude:
 *                 type: number
 *               longitude:
 *                 type: number
 *     responses:
 *       200:
 *         description: Test results
 */
router.post('/test-location', protect, admin, [
  body('latitude').isFloat({ min: -90, max: 90 }).withMessage('Invalid latitude'),
  body('longitude').isFloat({ min: -180, max: 180 }).withMessage('Invalid longitude'),
  validate
], testLocation);

/**
 * @swagger
 * /api/settings/geocode:
 *   get:
 *     summary: Helper endpoint for geocoding (instructions)
 *     tags: [Settings]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: address
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Geocoding instructions
 */
router.get('/geocode', protect, admin, geocodeAddress);

module.exports = router;
