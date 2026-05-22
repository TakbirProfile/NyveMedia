/**
 * ⚠️  SECURITY WARNING ⚠️
 * 
 * This file contains sensitive API keys and configuration.
 * NEVER commit this file to public repositories or version control.
 * 
 * TODO: IMMEDIATELY move these credentials to a secure backend server.
 * Replace these direct API calls with server-side proxies to:
 * 1. Hide API keys from client-side code
 * 2. Implement rate limiting and validation
 * 3. Add authentication and authorization layers
 * 4. Monitor and log API usage for security
 */

const CONFIG = {
  // RapidAPI Configuration for social media downloads
  RAPIDAPI_HOST: 'social-download-all-in-one.p.rapidapi.com',
  RAPIDAPI_KEY: 'd896a4098amsh0489f6baba75ef4p14be5djsn8d59062030c5', // ⚠️ SECURE THIS IMMEDIATELY
  
  // Supported Platforms
  PLATFORMS: [
    { 
      id: 'youtube',   
      regex: /(?:youtube\.com|youtu\.be)/i,              
      label: 'YouTube',   
      icon: '&#9654;', 
      cls: 'youtube' 
    },
    { 
      id: 'tiktok',    
      regex: /(?:tiktok\.com)/i,                         
      label: 'TikTok',    
      icon: '&#9835;', 
      cls: 'tiktok' 
    },
    { 
      id: 'facebook',  
      regex: /(?:facebook\.com|fb\.com|fb\.watch)/i,      
      label: 'Facebook',  
      icon: '&#120143;', 
      cls: 'facebook' 
    },
    { 
      id: 'instagram', 
      regex: /(?:instagram\.com|instagr\.am)/i,           
      label: 'Instagram', 
      icon: '&#128247;', 
      cls: 'instagram' 
    },
  ],
  
  // Platform name mapping for display
  PLATFORM_MAP: {
    youtube: 'YouTube',
    tiktok: 'TikTok',
    facebook: 'Facebook',
    instagram: 'Instagram',
  },
  
  // Form submission endpoint (Formspree)
  FEEDBACK_ENDPOINT: 'https://formspree.io/f/xykvewnr',
  
  // Fallback email for feedback
  FEEDBACK_EMAIL: 'contact@nyzexstudio.com',
  
  // UI Configuration
  INTRO_SCREEN_DURATION: 2000, // milliseconds
  TOAST_DURATION: 2000,
  
  // Debug mode (set to true to see console logs)
  DEBUG: false,
};
