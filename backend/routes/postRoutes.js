import express from 'express';
import Post from '../models/Post.js';
import { protect } from '../middleware/authMiddleware.js';
import { uploadCloud, cloudinary } from '../config/cloudinary.js';
import fs from 'fs';
import path from 'path';

const router = express.Router();

// @desc    Upload Post Image
// @route   POST /api/posts/upload
// @access  Private
router.post('/upload', protect, (req, res, next) => {
    uploadCloud.single('image')(req, res, function (err) {
        if (err) {
            console.error('Multer Upload Error:', err);
            return res.status(500).json({ message: 'Image upload failed. Please ensure Cloudinary credentials are set in .env' });
        }
        next();
    });
}, async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ message: 'No file uploaded' });
        }

        // Return full Cloudinary URL
        res.send(req.file.path);
    } catch (error) {
        console.error('Upload Error:', error);
        res.status(500).json({ message: 'Image upload failed' });
    }
});

// @desc    Create new post
// @route   POST /api/posts
// @access  Private
router.post('/', protect, async (req, res) => {
    const { title, description, category, price, images } = req.body;

    if (!title || !category || !price || !images) { // Basic validation
        return res.status(400).json({ message: 'Please fill in all required fields' });
    }

    try {
        const post = new Post({
            tailor: req.user._id,
            title,
            description,
            category,
            price,
            images
        });

        const createdPost = await post.save();
        res.status(201).json(createdPost);
    } catch (error) {
        console.error('Create Post Error:', error);
        res.status(500).json({ message: 'Server Error' });
    }
});

// @desc    Get logged-in tailor's posts
// @route   GET /api/posts/my-posts
// @access  Private
router.get('/my-posts', protect, async (req, res) => {
    try {
        const posts = await Post.find({ tailor: req.user._id }).sort({ createdAt: -1 });
        res.json(posts);
    } catch (error) {
        res.status(500).json({ message: 'Server Error' });
    }
});





// @desc    Delete post
// @route   DELETE /api/posts/:id
// @access  Private
router.delete('/:id', protect, async (req, res) => {
    try {
        const post = await Post.findById(req.params.id);

        if (post) {
            if (post.tailor.toString() !== req.user._id.toString()) {
                return res.status(401).json({ message: 'Not authorized' });
            }

            // Remove images from storage
            if (post.images && post.images.length > 0) {
                post.images.forEach(async (imageUrl) => {
                    try {
                        if (imageUrl.includes('cloudinary.com')) {
                            // Extract public ID from Cloudinary URL
                            // usually something like: http://res.cloudinary.com/.../image/upload/v1/.../folder/filename.jpg
                            const parts = imageUrl.split('/');
                            const filenameWithExt = parts.pop();
                            const folder = parts.pop();
                            const filename = filenameWithExt.split('.')[0];
                            const publicId = `${folder}/${filename}`;
                            await cloudinary.uploader.destroy(publicId);
                        } else {
                            // Legacy local file cleanup - secure from directory traversal
                            const filename = imageUrl.split('/uploads/')[1];
                            if (filename) {
                                const safeFilename = path.basename(filename);
                                const uploadsDir = path.resolve(process.cwd(), 'uploads');
                                const filePath = path.join(uploadsDir, safeFilename);
                                if (filePath.startsWith(uploadsDir) && fs.existsSync(filePath)) {
                                    fs.unlinkSync(filePath);
                                }
                            }
                        }
                    } catch (err) {
                        console.error('Error deleting file:', err);
                    }
                });
            }

            await post.deleteOne();
            res.json({ message: 'Post removed' });
        } else {
            res.status(404).json({ message: 'Post not found' });
        }
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
});

// @desc    Update post
// @route   PUT /api/posts/:id
// @access  Private
router.put('/:id', protect, async (req, res) => {
    try {
        const { title, description, category, price, images } = req.body;
        const post = await Post.findById(req.params.id);

        if (post) {
            if (post.tailor.toString() !== req.user._id.toString()) {
                return res.status(401).json({ message: 'Not authorized' });
            }

            post.title = title || post.title;
            post.description = description || post.description;
            post.category = category || post.category;
            post.price = price || post.price;
            post.images = images || post.images;

            const updatedPost = await post.save();
            res.json(updatedPost);
        } else {
            res.status(404).json({ message: 'Post not found' });
        }
    } catch (error) {
        res.status(500).json({ message: 'Server Error' });
    }
});

export default router;
