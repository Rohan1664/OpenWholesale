import app from './app.js';
import connectDB from './config/db.js';
import dotenv from 'dotenv';

dotenv.config();

const PORT = process.env.PORT || 5000;

// Connect to database
connectDB();

// Local development only
if (process.env.NODE_ENV !== 'production') {
    const server = app.listen(PORT, () => {
        console.log(`🚀 openwholesale-backend running on port ${PORT}`);
        console.log(
            `📧 Email notifications: ${
                process.env.SMTP_USER ? 'Enabled' : 'Disabled'
            }`
        );
        console.log(
            `☁️ Cloudinary: ${
                process.env.CLOUDINARY_CLOUD_NAME
                    ? 'Connected'
                    : 'Not configured'
            }`
        );
    });

    // Handle unhandled promise rejections
    process.on('unhandledRejection', (err) => {
        console.log(`Error: ${err.message}`);
        console.log('Shutting down server due to unhandled rejection');

        server.close(() => {
            process.exit(1);
        });
    });

    // Handle SIGTERM
    process.on('SIGTERM', () => {
        console.log('SIGTERM received. Shutting down gracefully');

        server.close(() => {
            console.log('Process terminated');
        });
    });
}

// Export Express app for Vercel
export default app;