const mongoose = require('mongoose');

const itemSchema = new mongoose.Schema(
    {
        title: {
            type: String,
            required: [true, 'Item name/title is required'],
            trim: true
        },

        type: {
            type: String,
            required: [true, 'Type must be specified (lost or found)'],
            enum: ['lost', 'found']
        },

        category: {
            type: String,
            required: [true, 'Category is required'],
            enum: [
                'Electronics',
                'Books',
                'ID Cards',
                'Wallets',
                'Bags',
                'Clothing',
                'Accessories',
                'Keys',
                'Other'
            ]
        },

        description: {
            type: String,
            required: [true, 'Description is required'],
            trim: true
        },

        location: {
            type: String,
            required: [true, 'Location is required'],
            trim: true,
            enum: [
                'Library',
                'Cafeteria',
                'Classroom',
                'Classroom Block',
                'Laboratory',
                'Academic Block',
                'Auditorium',
                'Sports Ground',
                'Hostel',
                'Parking Area',
                'Administrative Block',
                'Other'
            ]
        },

        locationDetails: {
            type: String,
            trim: true,
            default: ''
        },

        date: {
            type: Date,
            required: [true, 'Date is required'],
            default: Date.now
        },

        image: {
            type: String,
            default: ''
        },

        contactInfo: {
            type: String,
            required: [true, 'Contact information is required'],
            trim: true
        },

        status: {
            type: String,
            enum: ['active', 'claimed', 'resolved'],
            default: 'active'
        },

        reportedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: true
        },

        resolvedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User'
        },

        resolvedAt: {
            type: Date
        }
    },
    {
        timestamps: true
    }
);

// Compound text index for search queries
itemSchema.index({
    title: 'text',
    description: 'text',
    locationDetails: 'text'
});

module.exports = mongoose.model('Item', itemSchema);