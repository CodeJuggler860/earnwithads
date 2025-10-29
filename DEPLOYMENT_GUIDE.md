# Hostinger FTP Deployment Guide

## Prerequisites

1. **Hostinger Node.js Hosting** - You need Hostinger's Node.js hosting plan (not regular shared hosting)
2. **Git Repository** - Your code should be in a Git repository (GitHub, GitLab, etc.)
3. **Domain** - Your domain should be configured in Hostinger
4. **FTP Client** - FileZilla, WinSCP, or any FTP client (for file management)

## Step 1: Build the Application

The application has already been built successfully. The build files are in the `.next` directory.

**Note**: This is a Next.js application that requires Node.js hosting. For Hostinger, you'll need to use their Node.js hosting plan, not regular shared hosting.

## Step 2: Configure Hostinger Node.js Hosting

### 2.1 Access Hostinger Control Panel
1. Log in to your Hostinger account
2. Go to your Node.js hosting control panel
3. Navigate to "Node.js" → "Applications"

### 2.2 Create Node.js Application
1. Click "Create Application"
2. Choose your domain
3. Set Node.js version to 18 or higher
4. Set the startup file to `server.js` (we'll create this)
5. Set the application root to `/`

### 2.3 Get Deployment Credentials
1. Note down your Git repository URL
2. Set up deployment keys if needed
3. Configure environment variables (we'll do this later)

## Step 3: Deploy via Git

### 3.1 Connect Your Repository
1. In Hostinger Node.js control panel, go to "Git"
2. Connect your Git repository (GitHub, GitLab, etc.)
3. Set the branch to `main` or `master`
4. Enable automatic deployments

### 3.2 Configure Build Settings
1. Set build command: `npm install && npm run build`
2. Set start command: `npm start`
3. Set Node.js version to 18 or higher

### 3.3 Environment Variables
Set these environment variables in Hostinger:
- `NODE_ENV=production`
- `PORT=3000` (or the port provided by Hostinger)

### 3.4 Deploy
1. Click "Deploy" in the Hostinger control panel
2. Wait for the build to complete
3. Your app will be available at your domain

## Step 4: Configure Domain and SSL

### 4.1 Domain Configuration
1. In Hostinger control panel, go to "Domains"
2. Point your domain to the Node.js application
3. Set up DNS records if needed

### 4.2 Enable SSL (Recommended)
1. In Hostinger control panel, go to "SSL"
2. Enable SSL certificate for your domain
3. Force HTTPS redirect (usually automatic with Hostinger)

### 4.3 Custom Domain (Optional)
If you want to use a custom domain:
1. Add your domain in the Node.js application settings
2. Update DNS records to point to Hostinger's servers
3. Wait for DNS propagation (can take up to 24 hours)

## Step 5: Environment Configuration

### 5.1 Firebase Configuration
Your Firebase configuration is already set up in the code. Make sure your Firebase project settings allow your domain:

1. Go to Firebase Console
2. Navigate to Authentication → Settings → Authorized domains
3. Add your domain (e.g., `yourdomain.com`)

### 5.2 CORS Configuration
If you encounter CORS issues, you may need to configure Firebase Storage CORS rules (though we're using data URLs now).

## Step 6: Test Your Deployment

### 6.1 Basic Functionality Test
1. Visit your domain
2. Test user registration/login
3. Test plan purchase flow
4. Test admin dashboard (if you have admin access)

### 6.2 Common Issues & Solutions

#### Issue: 404 Errors on Routes
**Solution**: Make sure the `.htaccess` file is properly configured for client-side routing.

#### Issue: Firebase Authentication Not Working
**Solution**: 
1. Check Firebase console for authorized domains
2. Verify Firebase configuration in the code
3. Check browser console for errors

#### Issue: Images Not Loading
**Solution**: 
1. Check file permissions (should be 644 for files, 755 for directories)
2. Verify file paths are correct
3. Check if files were uploaded completely

#### Issue: Performance Issues
**Solution**:
1. Enable Gzip compression in .htaccess
2. Set proper cache headers
3. Optimize images if needed

## Step 7: Maintenance

### 7.1 Regular Updates
To update your application:
1. Build the new version locally: `npm run build`
2. Upload the new `out` directory contents to `public_html`
3. Test the updated functionality

### 7.2 Backup Strategy
1. Regularly backup your `public_html` directory
2. Keep local copies of your source code
3. Document any custom configurations

## Step 8: Performance Optimization

### 8.1 Enable Caching
Add to your `.htaccess`:
```apache
# Cache HTML files for 1 hour
<FilesMatch "\.html$">
    ExpiresActive On
    ExpiresDefault "access plus 1 hour"
</FilesMatch>

# Cache JavaScript and CSS for 1 year
<FilesMatch "\.(js|css)$">
    ExpiresActive On
    ExpiresDefault "access plus 1 year"
</FilesMatch>
```

### 8.2 Enable Compression
Make sure Gzip compression is enabled in your .htaccess file.

## Troubleshooting

### Common FTP Issues
1. **Connection Refused**: Check if FTP is enabled in Hostinger
2. **Authentication Failed**: Verify username/password
3. **Upload Fails**: Check disk space and file permissions

### Common Website Issues
1. **White Screen**: Check browser console for JavaScript errors
2. **Styling Issues**: Verify CSS files are uploaded correctly
3. **Functionality Broken**: Check Firebase configuration and network requests

## Support

If you encounter issues:
1. Check Hostinger's knowledge base
2. Contact Hostinger support
3. Check browser console for error messages
4. Verify all files were uploaded correctly

## Security Notes

1. **File Permissions**: Set appropriate permissions (644 for files, 755 for directories)
2. **HTTPS**: Always use HTTPS in production
3. **Firebase Rules**: Configure proper Firebase security rules
4. **Regular Updates**: Keep your application updated

---

**Your Earn with Ads application is now ready for deployment!** 🚀
