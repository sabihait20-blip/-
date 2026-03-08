/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { 
  Clock, 
  MapPin, 
  Phone, 
  Facebook, 
  TrendingUp, 
  Menu, 
  Search, 
  Radio, 
  User,
  ChevronRight,
  Info,
  MessageSquare,
  Send,
  Twitter,
  Plus,
  X,
  Image as ImageIcon,
  CheckCircle2
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { MOCK_NEWS, CATEGORIES, NewsPost, Reporter, MOCK_REPORTER, SREEBARDI_UNIONS } from './types';
import { sanityClient, urlFor } from './services/sanityClient';
import { db, auth } from './firebase';
import { 
  collection, 
  onSnapshot, 
  query, 
  orderBy, 
  addDoc, 
  updateDoc, 
  doc, 
  increment, 
  serverTimestamp,
  getDocs,
  setDoc,
  getDoc
} from 'firebase/firestore';

// Error Handling Spec for Firestore Permissions
enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId: string | undefined;
    email: string | null | undefined;
    emailVerified: boolean | undefined;
    isAnonymous: boolean | undefined;
    tenantId: string | null | undefined;
    providerInfo: {
      providerId: string;
      displayName: string | null;
      email: string | null;
      photoUrl: string | null;
    }[];
  }
}

function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo: auth.currentUser?.providerData.map(provider => ({
        providerId: provider.providerId,
        displayName: provider.displayName,
        email: provider.email,
        photoUrl: provider.photoURL
      })) || []
    },
    operationType,
    path
  }
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

// Error Boundary Component
class ErrorBoundary extends React.Component<{ children: React.ReactNode }, { hasError: boolean, error: any }> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: any) {
    return { hasError: true, error };
  }

  render() {
    if (this.state.hasError) {
      let message = "কিছু একটা ভুল হয়েছে।";
      try {
        const parsed = JSON.parse(this.state.error.message);
        if (parsed.error.includes('Missing or insufficient permissions')) {
          message = "আপনার এই কাজটি করার অনুমতি নেই।";
        }
      } catch (e) {}
      
      return (
        <div className="min-h-screen flex items-center justify-center bg-slate-50 p-4">
          <div className="bg-white p-8 rounded-2xl shadow-xl max-w-md w-full text-center">
            <div className="bg-red-100 text-red-600 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
              <Info size={32} />
            </div>
            <h2 className="text-2xl font-black text-slate-900 mb-2">ওহ না!</h2>
            <p className="text-slate-600 mb-6">{message}</p>
            <button 
              onClick={() => window.location.reload()}
              className="bg-red-600 text-white px-6 py-3 rounded-xl font-bold hover:bg-red-700 transition-colors"
            >
              আবার চেষ্টা করুন
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

// Helper for Bengali Numbers and Date
const toBengaliNumber = (num: number | string) => {
  const bengaliNumbers = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];
  return num.toString().replace(/\d/g, (d) => bengaliNumbers[parseInt(d)]);
};

const getBengaliDate = () => {
  const date = new Date();
  const days = ['রবিবার', 'সোমবার', 'মঙ্গলবার', 'বুধবার', 'বৃহস্পতিবার', 'শুক্রবার', 'শনিবার'];
  const months = [
    'জানুয়ারি', 'ফেব্রুয়ারি', 'মার্চ', 'এপ্রিল', 'মে', 'জুন', 
    'জুলাই', 'আগস্ট', 'সেপ্টেম্বর', 'অক্টোবর', 'নভেম্বর', 'ডিসেম্বর'
  ];
  
  const dayName = days[date.getDay()];
  const day = toBengaliNumber(date.getDate());
  const month = months[date.getMonth()];
  const year = toBengaliNumber(date.getFullYear());
  const time = toBengaliNumber(date.toLocaleTimeString('bn-BD', { hour: '2-digit', minute: '2-digit', second: '2-digit' }));

  return `${time} | ${dayName}, ${day} ${month} ${year}`;
};

const ReporterBadge = ({ reporter }: { reporter: Reporter }) => {
  const imageUrl = reporter.image.startsWith('http') ? reporter.image : urlFor(reporter.image).url();
  
  return (
    <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 flex flex-col sm:flex-row items-center gap-4 mb-6 shadow-sm">
      <img 
        src={imageUrl} 
        alt={reporter.name} 
        className="w-20 h-20 rounded-full object-cover border-2 border-red-500 p-0.5"
        referrerPolicy="no-referrer"
      />
      <div className="flex-1 text-center sm:text-left">
        <h4 className="text-xl font-bold text-slate-800">{reporter.name}</h4>
      </div>
      <div className="bg-red-600 text-white px-4 py-1 rounded-full text-xs font-bold uppercase tracking-wider">
        সংবাদদাতা
      </div>
    </div>
  );
};

const ShareButtons = ({ title, url, variant = 'default' }: { title: string; url: string; variant?: 'default' | 'small' }) => {
  const encodedTitle = encodeURIComponent(title);
  const encodedUrl = encodeURIComponent(url);

  const shareLinks = [
    { 
      name: 'Facebook', 
      icon: <Facebook size={variant === 'small' ? 14 : 18} />, 
      color: 'bg-[#1877F2]', 
      url: `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}` 
    },
    { 
      name: 'Twitter', 
      icon: <Twitter size={variant === 'small' ? 14 : 18} />, 
      color: 'bg-[#1DA1F2]', 
      url: `https://twitter.com/intent/tweet?url=${encodedUrl}&text=${encodedTitle}` 
    },
    { 
      name: 'WhatsApp', 
      icon: <MessageSquare size={variant === 'small' ? 14 : 18} />, 
      color: 'bg-[#25D366]', 
      url: `https://api.whatsapp.com/send?text=${encodedTitle}%20${encodedUrl}` 
    },
  ];

  return (
    <div className={`flex items-center gap-2 ${variant === 'default' ? 'my-4' : ''}`}>
      <span className="text-xs font-bold text-slate-500 mr-1">শেয়ার:</span>
      {shareLinks.map((link) => (
        <a
          key={link.name}
          href={link.url}
          target="_blank"
          rel="noopener noreferrer"
          onClick={(e) => e.stopPropagation()}
          className={`${link.color} text-white p-1.5 rounded-full hover:opacity-80 transition-opacity shadow-sm flex items-center justify-center`}
          title={link.name}
        >
          {link.icon}
        </a>
      ))}
    </div>
  );
};

const NewsCard = ({ post, onClick }: { post: NewsPost; onClick: () => void }) => {
  const imageUrl = post.image.startsWith('http') ? post.image : urlFor(post.image).url();
  
  return (
    <motion.div 
      whileHover={{ y: -5 }}
      className="bg-white rounded-xl overflow-hidden shadow-sm border border-slate-100 cursor-pointer group"
      onClick={onClick}
    >
      <div className="relative aspect-video overflow-hidden">
        <img 
          src={imageUrl} 
          alt={post.title} 
          className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
          referrerPolicy="no-referrer"
        />
        <div className="absolute top-2 left-2 bg-red-600 text-white text-xs px-2 py-1 rounded font-bold">
          {post.category}
        </div>
      </div>
      <div className="p-4">
        <h3 className="text-lg font-bold text-slate-900 leading-snug group-hover:text-red-600 transition-colors line-clamp-2">
          {post.title}
        </h3>
        <p className="text-slate-500 text-sm mt-2 line-clamp-2">
          {post.summary}
        </p>
        <div className="flex items-center justify-between mt-4 pt-4 border-t border-slate-50 text-xs text-slate-400">
          <div className="flex items-center gap-3">
            <span className="flex items-center gap-1"><Clock size={12} /> {post.date}</span>
            {post.union && (
              <span className="flex items-center gap-1 text-slate-500 font-bold">
                <MapPin size={12} /> {post.union}
              </span>
            )}
          </div>
          <span className="flex items-center gap-1"><TrendingUp size={12} /> {toBengaliNumber(post.views)} ভিউ</span>
        </div>
      </div>
    </motion.div>
  );
};

export default function App() {
  const [selectedPost, setSelectedPost] = useState<NewsPost | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [showAboutUs, setShowAboutUs] = useState(false);
  const [showPrivacyPolicy, setShowPrivacyPolicy] = useState(false);
  const [showTerms, setShowTerms] = useState(false);
  const [currentTime, setCurrentTime] = useState(getBengaliDate());
  const [newsPosts, setNewsPosts] = useState<NewsPost[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);
  const [commentName, setCommentName] = useState('');
  const [commentText, setCommentText] = useState('');
  const [showPostModal, setShowPostModal] = useState(false);
  const [postTitle, setPostTitle] = useState('');
  const [posterName, setPosterName] = useState('');
  const [postContent, setPostContent] = useState('');
  const [postUnion, setPostUnion] = useState(SREEBARDI_UNIONS[0]);
  const [postImage, setPostImage] = useState<string | null>(null);
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const [isPosting, setIsPosting] = useState(false);
  const [postSuccess, setPostSuccess] = useState(false);
  const hasCheckedUrl = React.useRef(false);

  // Check Admin Status
  useEffect(() => {
    const unsubscribe = auth.onAuthStateChanged((user) => {
      if (user && user.email === "sribordi2130@gmail.com" && user.emailVerified) {
        setIsAdmin(true);
      } else {
        setIsAdmin(false);
      }
    });
    return () => unsubscribe();
  }, []);

  // Fetch News from Firestore
  useEffect(() => {
    const q = query(collection(db, 'news'), orderBy('date', 'desc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const posts = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as NewsPost[];
      
      if (posts.length === 0 && !isLoading) {
        // Seed initial data if empty (only for demo/first run)
        seedInitialData();
      } else {
        setNewsPosts(posts);
        setIsLoading(false);
        
        if (!hasCheckedUrl.current) {
          const params = new URLSearchParams(window.location.search);
          const postId = params.get('post');
          if (postId) {
            const post = posts.find(p => p.id === postId);
            if (post) {
              setSelectedPost(post);
            }
          }
          hasCheckedUrl.current = true;
        }
      }
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'news');
    });

    return () => unsubscribe();
  }, []);

  // Handle browser back/forward buttons
  useEffect(() => {
    const handlePopState = () => {
      const params = new URLSearchParams(window.location.search);
      const postId = params.get('post');
      if (postId) {
        const post = newsPosts.find(p => p.id === postId);
        if (post) {
          setSelectedPost(post);
          setShowAboutUs(false);
          setShowPrivacyPolicy(false);
          setShowTerms(false);
        }
      } else {
        setSelectedPost(null);
        setShowAboutUs(false);
        setShowPrivacyPolicy(false);
        setShowTerms(false);
      }
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [newsPosts]);

  const seedInitialData = async () => {
    try {
      for (let i = 0; i < MOCK_NEWS.length; i++) {
        const post = MOCK_NEWS[i];
        const { id, ...postData } = post;
        await addDoc(collection(db, 'news'), {
          ...postData,
          union: SREEBARDI_UNIONS[i % SREEBARDI_UNIONS.length],
          views: 0,
          comments: []
        });
      }
    } catch (error) {
      console.error("Seeding failed:", error);
    }
  };

  // Fetch Comments for Selected Post
  useEffect(() => {
    if (!selectedPost) return;

    const q = query(
      collection(db, `news/${selectedPost.id}/comments`), 
      orderBy('createdAt', 'desc')
    );
    
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const comments = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      setSelectedPost(prev => prev ? { ...prev, comments: comments as any } : null);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, `news/${selectedPost.id}/comments`);
    });

    return () => unsubscribe();
  }, [selectedPost?.id]);

  const getFormattedDate = () => {
    const date = new Date();
    const months = [
      'জানুয়ারি', 'ফেব্রুয়ারি', 'মার্চ', 'এপ্রিল', 'মে', 'জুন', 
      'জুলাই', 'আগস্ট', 'সেপ্টেম্বর', 'অক্টোবর', 'নভেম্বর', 'ডিসেম্বর'
    ];
    const day = toBengaliNumber(date.getDate());
    const month = months[date.getMonth()];
    const year = toBengaliNumber(date.getFullYear());
    return `${day} ${month} ${year}`;
  };

  const handleCommentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentName.trim() || !commentText.trim() || !selectedPost) return;

    try {
      await addDoc(collection(db, `news/${selectedPost.id}/comments`), {
        userName: commentName,
        text: commentText,
        date: getFormattedDate(),
        createdAt: serverTimestamp()
      });
      setCommentName('');
      setCommentText('');
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `news/${selectedPost.id}/comments`);
    }
  };

  const incrementViews = async (postId: string) => {
    try {
      const postRef = doc(db, 'news', postId);
      await updateDoc(postRef, {
        views: increment(1)
      });
    } catch (error) {
      // Silently fail view increment if permissions fail, don't crash the app
      console.warn("View increment failed:", error);
    }
  };

  const handlePostClick = (post: NewsPost) => {
    setSelectedPost(post);
    setShowAboutUs(false);
    setShowPrivacyPolicy(false);
    setShowTerms(false);
    incrementViews(post.id);
    window.history.pushState({}, '', `/?post=${post.id}`);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 10 * 1024 * 1024) { // Limit to 10MB
        alert("ছবিটি অনেক বড়! দয়া করে ১০ মেগাবাইটের নিচের ছবি ব্যবহার করুন।");
        return;
      }
      
      setIsUploadingImage(true);
      try {
        const reader = new FileReader();
        reader.readAsDataURL(file);
        reader.onload = (event) => {
          const img = new Image();
          img.src = event.target?.result as string;
          img.onload = () => {
            const canvas = document.createElement('canvas');
            const MAX_WIDTH = 800;
            const MAX_HEIGHT = 800;
            let width = img.width;
            let height = img.height;

            if (width > height) {
              if (width > MAX_WIDTH) {
                height *= MAX_WIDTH / width;
                width = MAX_WIDTH;
              }
            } else {
              if (height > MAX_HEIGHT) {
                width *= MAX_HEIGHT / height;
                height = MAX_HEIGHT;
              }
            }

            canvas.width = width;
            canvas.height = height;
            const ctx = canvas.getContext('2d');
            if (ctx) {
              ctx.drawImage(img, 0, 0, width, height);
              const dataUrl = canvas.toDataURL('image/jpeg', 0.7);
              
              if (dataUrl.length > 800 * 1024) {
                 alert("ছবিটি কম্প্রেস করার পরও অনেক বড়। দয়া করে অন্য ছবি ব্যবহার করুন।");
              } else {
                 setPostImage(dataUrl);
              }
            } else {
              alert("ছবি আপলোড ব্যর্থ হয়েছে। আবার চেষ্টা করুন।");
            }
            setIsUploadingImage(false);
          };
          img.onerror = () => {
             alert("ছবি আপলোড ব্যর্থ হয়েছে। আবার চেষ্টা করুন।");
             setIsUploadingImage(false);
          };
        };
        reader.onerror = () => {
          alert("ছবি আপলোড ব্যর্থ হয়েছে। আবার চেষ্টা করুন।");
          setIsUploadingImage(false);
        };
      } catch (error) {
        console.error("Image upload error:", error);
        alert("ছবি আপলোড ব্যর্থ হয়েছে। ইন্টারনেট কানেকশন চেক করুন।");
        setIsUploadingImage(false);
      }
    }
  };

  const handleNewsSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!postTitle.trim() || !postContent.trim() || !posterName.trim()) {
      alert("সবগুলো ঘর পূরণ করুন।");
      return;
    }

    const finalImage = postImage || "https://i.postimg.cc/FFnwx2kM/IMG-20260307-173941.png";

    setIsPosting(true);
    try {
      const newsData = {
        title: postTitle,
        summary: postContent.substring(0, 100) + '...',
        content: postContent,
        image: finalImage,
        category: postUnion, // Union becomes the category
        union: postUnion,
        views: 0,
        date: getFormattedDate(),
        reporter: {
          ...MOCK_REPORTER,
          name: posterName // User provided name
        },
        comments: []
      };

      await addDoc(collection(db, 'news'), newsData);
      
      setPostSuccess(true);
      setTimeout(() => {
        setShowPostModal(false);
        setPostSuccess(false);
        setPostTitle('');
        setPosterName('');
        setPostContent('');
        setPostImage(null);
      }, 2000);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'news');
    } finally {
      setIsPosting(false);
    }
  };

  useEffect(() => {
    if (selectedPost) {
      document.title = `${selectedPost.title} | শ্রীবরদী২১৩০`;
    } else if (showAboutUs) {
      document.title = `আমাদের সম্পর্কে | শ্রীবরদী২১৩০`;
    } else if (showPrivacyPolicy) {
      document.title = `গোপনীয়তা নীতি | শ্রীবরদী২১৩০`;
    } else if (showTerms) {
      document.title = `ব্যবহারের শর্তাবলী | শ্রীবরদী২১৩০`;
    } else if (selectedCategory) {
      document.title = `${selectedCategory} সংবাদ | শ্রীবরদী২১৩০`;
    } else {
      document.title = 'শ্রীবরদী২১৩০ | সত্যের সন্ধানে প্রতিদিন';
    }
  }, [selectedPost, selectedCategory, showAboutUs, showPrivacyPolicy, showTerms]);

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(getBengaliDate()), 1000);
    return () => clearInterval(timer);
  }, []);

  const topPosts = [...newsPosts].sort((a, b) => b.views - a.views).slice(0, 5);
  const mainNews = selectedCategory 
    ? newsPosts.filter(post => post.category === selectedCategory).slice(0, 20)
    : newsPosts.slice(0, 20);

  return (
    <ErrorBoundary>
      {/* Post News Modal */}
      <AnimatePresence>
        {showPostModal && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4 backdrop-blur-sm"
            onClick={() => !isPosting && setShowPostModal(false)}
          >
            <motion.div 
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.9, y: 20 }}
              className="bg-white rounded-2xl p-6 md:p-8 max-w-2xl w-full shadow-2xl relative"
              onClick={e => e.stopPropagation()}
            >
              <button 
                onClick={() => setShowPostModal(false)}
                className="absolute top-4 right-4 text-slate-400 hover:text-red-600 transition-colors"
              >
                <X size={24} />
              </button>

              {postSuccess ? (
                <div className="text-center py-12">
                  <div className="bg-green-100 text-green-600 w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-6">
                    <CheckCircle2 size={48} />
                  </div>
                  <h3 className="text-2xl font-black text-slate-900 mb-2">সফল হয়েছে!</h3>
                  <p className="text-slate-600">আপনার সংবাদটি সফলভাবে পোস্ট করা হয়েছে।</p>
                </div>
              ) : (
                <>
                  <div className="flex items-center gap-3 mb-6 border-b pb-4">
                    <div className="bg-red-600 p-2 rounded-lg">
                      <Plus className="text-white" size={24} />
                    </div>
                    <h3 className="text-2xl font-black text-slate-900">সংবাদ পোস্ট করুন</h3>
                  </div>

                  <form onSubmit={handleNewsSubmit} className="space-y-4">
                    <div>
                      <label className="block text-sm font-bold text-slate-700 mb-1">শিরোনাম</label>
                      <input 
                        type="text" 
                        value={postTitle}
                        onChange={(e) => setPostTitle(e.target.value)}
                        placeholder="সংবাদের শিরোনাম লিখুন..."
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl py-3 px-4 text-sm focus:ring-2 focus:ring-red-600 outline-none"
                        required
                      />
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-bold text-slate-700 mb-1">আপনার নাম</label>
                        <input 
                          type="text" 
                          value={posterName}
                          onChange={(e) => setPosterName(e.target.value)}
                          placeholder="আপনার নাম লিখুন..."
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl py-3 px-4 text-sm focus:ring-2 focus:ring-red-600 outline-none"
                          required
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-bold text-slate-700 mb-1">ইউনিয়ন/পৌরসভা (শ্রীবরদী)</label>
                        <select 
                          value={postUnion}
                          onChange={(e) => setPostUnion(e.target.value)}
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl py-3 px-4 text-sm focus:ring-2 focus:ring-red-600 outline-none"
                        >
                          {SREEBARDI_UNIONS.map(union => (
                            <option key={union} value={union}>{union}</option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div>
                      <label className="block text-sm font-bold text-slate-700 mb-1">ছবি আপলোড</label>
                      <label className={`w-full bg-slate-50 border border-slate-200 border-dashed rounded-xl py-3 px-4 text-sm flex items-center justify-center gap-2 transition-colors ${isUploadingImage ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer hover:bg-slate-100'}`}>
                        {isUploadingImage ? (
                          <>
                            <div className="w-5 h-5 border-2 border-red-600 border-t-transparent rounded-full animate-spin"></div>
                            <span className="text-slate-500 truncate">ছবি আপলোড হচ্ছে...</span>
                          </>
                        ) : (
                          <>
                            <ImageIcon size={18} className="text-slate-400" />
                            <span className="text-slate-500 truncate">{postImage ? "নতুন ছবি সিলেক্ট করুন" : "ছবি সিলেক্ট করুন"}</span>
                            <input 
                              type="file" 
                              accept="image/*"
                              onChange={handleImageUpload}
                              className="hidden"
                              disabled={isUploadingImage}
                            />
                          </>
                        )}
                      </label>
                    </div>

                    {postImage && (
                      <div className="relative w-full aspect-video rounded-xl overflow-hidden border border-slate-200">
                        <img src={postImage} alt="Preview" className="w-full h-full object-cover" />
                        <button 
                          type="button"
                          onClick={() => setPostImage(null)}
                          className="absolute top-2 right-2 bg-black/50 text-white p-1 rounded-full hover:bg-red-600"
                        >
                          <X size={16} />
                        </button>
                      </div>
                    )}

                    <div>
                      <label className="block text-sm font-bold text-slate-700 mb-1">বিস্তারিত সংবাদ</label>
                      <textarea 
                        value={postContent}
                        onChange={(e) => setPostContent(e.target.value)}
                        placeholder="সংবাদের বিস্তারিত এখানে লিখুন..."
                        rows={6}
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl py-3 px-4 text-sm focus:ring-2 focus:ring-red-600 outline-none resize-none"
                        required
                      ></textarea>
                    </div>

                    <button 
                      type="submit"
                      disabled={isPosting || isUploadingImage}
                      className="w-full bg-red-600 text-white py-4 rounded-xl font-bold hover:bg-red-700 transition-all shadow-lg shadow-red-200 flex items-center justify-center gap-2 disabled:opacity-50"
                    >
                      {isPosting ? (
                        <>
                          <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                          পোস্ট হচ্ছে...
                        </>
                      ) : (
                        <>
                          <Send size={20} /> সংবাদ প্রকাশ করুন
                        </>
                      )}
                    </button>
                  </form>
                </>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Top Bar */}
      <div className="bg-slate-900 text-white py-2 text-sm px-4 sticky top-0 z-40 shadow-md">
        <div className="max-w-7xl mx-auto flex justify-between items-center">
          <div className="flex items-center gap-2">
            <Clock size={14} className="text-red-500" />
            <span className="text-[10px] sm:text-sm truncate">{currentTime}</span>
          </div>
          <div className="flex gap-2 sm:gap-4 items-center">
            <button 
              onClick={() => setShowPostModal(true)}
              className="flex items-center gap-1 bg-red-600 text-white px-3 sm:px-4 py-1 rounded-full hover:bg-red-700 transition-all font-bold cursor-pointer shadow-lg shadow-red-900/40 transform hover:scale-105 active:scale-95"
            >
              <Plus size={14} /> পোস্ট করুন
            </button>
          </div>
        </div>
      </div>

      {/* Header */}
      <header className="bg-white border-b border-slate-200 py-4 md:py-6 px-4">
        <div className="max-w-7xl mx-auto flex flex-col lg:flex-row justify-between items-center gap-6">
          <div className="flex items-center gap-3 cursor-pointer group" onClick={() => {
            setSelectedPost(null);
            setSelectedCategory(null);
            setShowAboutUs(false);
            setShowPrivacyPolicy(false);
            setShowTerms(false);
            window.history.pushState({}, '', '/');
          }}>
            <div className="bg-red-600 p-2 rounded-lg group-hover:rotate-12 transition-transform">
              <Radio className="text-white animate-pulse" size={28} />
            </div>
            <div className="text-center lg:text-left">
              <h1 className="text-2xl md:text-3xl font-black tracking-tighter text-slate-900">শ্রীবরদী<span className="text-red-600">২১৩০</span></h1>
              <p className="text-[10px] md:text-xs text-slate-500 font-bold uppercase tracking-widest">সত্যের সন্ধানে প্রতিদিন</p>
            </div>
          </div>
          
          {/* Ad Banner */}
          <div className="w-full lg:w-[728px] h-[60px] md:h-[90px] bg-slate-100 rounded border border-slate-200 flex items-center justify-center text-slate-400 text-xs md:text-sm font-medium relative overflow-hidden">
            <img 
              src="https://picsum.photos/seed/ad1/728/90" 
              alt="Ad Banner" 
              className="absolute inset-0 w-full h-full object-cover opacity-40"
              referrerPolicy="no-referrer"
            />
            <span className="relative z-10 bg-white/90 px-3 py-1 rounded shadow-sm">বিজ্ঞাপন (sribordi2130@gmail.com)</span>
          </div>
        </div>
      </header>

      {/* Breaking News */}
      <div className="bg-red-600 text-white overflow-hidden flex items-center">
        <div className="bg-slate-900 px-6 py-3 font-bold whitespace-nowrap z-10 flex items-center gap-2 shadow-xl">
          <span className="relative flex h-3 w-3">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-3 w-3 bg-red-500"></span>
          </span>
          ব্রেকিং নিউজ
        </div>
        <div className="flex-1 relative h-12 flex items-center">
          <div className="animate-marquee font-bold text-lg">
            {newsPosts.slice(0, 5).map((n, i) => (
              <span key={i} className="mx-8 cursor-pointer hover:underline" onClick={() => handlePostClick(n)}>
                • {n.title}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto py-8 px-4">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          
          {/* Left Column: News Grid or Post Detail or About Us */}
          <div className="lg:col-span-8">
            <AnimatePresence mode="wait">
              {isLoading ? (
                <div className="flex flex-col items-center justify-center py-20">
                  <div className="w-12 h-12 border-4 border-red-600 border-t-transparent rounded-full animate-spin mb-4"></div>
                  <p className="text-slate-500 font-bold">সংবাদ লোড হচ্ছে...</p>
                </div>
              ) : showAboutUs ? (
                <motion.div 
                  key="about"
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -20 }}
                  className="bg-white rounded-2xl p-8 shadow-sm border border-slate-100"
                >
                  <div className="flex items-center gap-3 mb-8 border-b pb-6">
                    <div className="bg-red-600 p-3 rounded-2xl shadow-lg shadow-red-200">
                      <Info className="text-white" size={32} />
                    </div>
                    <div>
                      <h2 className="text-3xl font-black text-slate-900">আমাদের সম্পর্কে</h2>
                      <p className="text-slate-500 font-bold">শ্রীবরদী২১৩০ - সত্যের সন্ধানে প্রতিদিন</p>
                    </div>
                  </div>

                  <div className="prose prose-slate max-w-none space-y-6 text-slate-700 leading-relaxed">
                    <section>
                      <h3 className="text-xl font-bold text-slate-900 mb-3 flex items-center gap-2">
                        <CheckCircle2 className="text-red-600" size={20} /> আমাদের লক্ষ্য
                      </h3>
                      <p>
                        'শ্রীবরদী২১৩০' একটি স্বাধীন ও নিরপেক্ষ সংবাদ মাধ্যম। আমাদের মূল লক্ষ্য হলো শ্রীবরদী উপজেলার সঠিক, বস্তুনিষ্ঠ এবং নিরপেক্ষ সংবাদ সবার আগে পাঠকদের কাছে পৌঁছে দেওয়া। আমরা বিশ্বাস করি, একটি সচেতন সমাজ গঠনে তথ্যের অবাধ প্রবাহ অপরিহার্য।
                      </p>
                    </section>

                    <section>
                      <h3 className="text-xl font-bold text-slate-900 mb-3 flex items-center gap-2">
                        <CheckCircle2 className="text-red-600" size={20} /> আমরা কেন আলাদা?
                      </h3>
                      <p>
                        আমরা কেবল সংবাদ পরিবেশন করি না, বরং সংবাদের পেছনের সত্য উদঘাটনে কাজ করি। আমাদের রয়েছে একঝাঁক তরুণ ও উদ্যমী নাগরিক সাংবাদিক, যারা সরাসরি মাঠ পর্যায় থেকে তথ্য সংগ্রহ করেন। আমরা কোনো রাজনৈতিক বা বাণিজ্যিক গোষ্ঠীর দ্বারা প্রভাবিত নই।
                      </p>
                    </section>

                    <section className="bg-slate-50 p-6 rounded-2xl border border-slate-100">
                      <h3 className="text-xl font-bold text-slate-900 mb-3">আমাদের অঙ্গীকার</h3>
                      <ul className="list-disc list-inside space-y-2">
                        <li>সঠিক ও যাচাইকৃত তথ্য প্রদান।</li>
                        <li>নিরপেক্ষতা বজায় রাখা।</li>
                        <li>জনগণের সমস্যার কথা তুলে ধরা।</li>
                        <li>দ্রুততম সময়ে সংবাদ পরিবেশন।</li>
                      </ul>
                    </section>
                  </div>

                  <button 
                    onClick={() => setShowAboutUs(false)}
                    className="mt-10 w-full bg-slate-900 text-white py-4 rounded-xl font-bold hover:bg-slate-800 transition-all flex items-center justify-center gap-2"
                  >
                    হোম পেজে ফিরে যান
                  </button>
                </motion.div>
              ) : showPrivacyPolicy ? (
                <motion.div 
                  key="privacy"
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -20 }}
                  className="bg-white rounded-2xl p-8 shadow-sm border border-slate-100"
                >
                  <div className="flex items-center gap-3 mb-8 border-b pb-6">
                    <div className="bg-red-600 p-3 rounded-2xl shadow-lg shadow-red-200">
                      <CheckCircle2 className="text-white" size={32} />
                    </div>
                    <div>
                      <h2 className="text-3xl font-black text-slate-900">গোপনীয়তা নীতি</h2>
                      <p className="text-slate-500 font-bold">Privacy Policy - শ্রীবরদী২১৩০</p>
                    </div>
                  </div>

                  <div className="prose prose-slate max-w-none space-y-6 text-slate-700 leading-relaxed">
                    <section>
                      <h3 className="text-xl font-bold text-slate-900 mb-3">১. তথ্য সংগ্রহ</h3>
                      <p>
                        আমরা যখন আমাদের ওয়েবসাইটে কোনো সংবাদ বা মন্তব্য পোস্ট করার সুযোগ দেই, তখন আমরা আপনার নাম এবং কিছু ক্ষেত্রে ইমেল সংগ্রহ করতে পারি। এই তথ্যগুলো শুধুমাত্র আপনার পরিচয় নিশ্চিত করার জন্য ব্যবহার করা হয়।
                      </p>
                    </section>

                    <section>
                      <h3 className="text-xl font-bold text-slate-900 mb-3">২. তথ্যের ব্যবহার</h3>
                      <p>
                        সংগৃহীত তথ্যগুলো আমরা আমাদের সেবার মানোন্নয়ন এবং আপনাদের সাথে যোগাযোগের জন্য ব্যবহার করি। আমরা আপনার কোনো ব্যক্তিগত তথ্য তৃতীয় পক্ষের কাছে বিক্রি বা শেয়ার করি না।
                      </p>
                    </section>

                    <section>
                      <h3 className="text-xl font-bold text-slate-900 mb-3">৩. কুকিজ (Cookies)</h3>
                      <p>
                        আমাদের ওয়েবসাইট ব্যবহারকারীর অভিজ্ঞতা উন্নত করতে 'কুকিজ' ব্যবহার করতে পারে। আপনি চাইলে আপনার ব্রাউজার সেটিং থেকে কুকিজ বন্ধ করে রাখতে পারেন।
                      </p>
                    </section>

                    <section>
                      <h3 className="text-xl font-bold text-slate-900 mb-3">৪. নিরাপত্তা</h3>
                      <p>
                        আপনার তথ্যের নিরাপত্তা নিশ্চিত করা আমাদের কাছে অত্যন্ত গুরুত্বপূর্ণ। আমরা তথ্যের সুরক্ষায় প্রয়োজনীয় সকল কারিগরি ব্যবস্থা গ্রহণ করি।
                      </p>
                    </section>

                    <section>
                      <h3 className="text-xl font-bold text-slate-900 mb-3">৫. পরিবর্তন</h3>
                      <p>
                        আমরা যেকোনো সময় আমাদের গোপনীয়তা নীতি পরিবর্তন বা পরিমার্জন করার অধিকার রাখি। যেকোনো বড় পরিবর্তনের ক্ষেত্রে আমরা ওয়েবসাইটের মাধ্যমে আপনাদের অবহিত করব।
                      </p>
                    </section>
                  </div>

                  <button 
                    onClick={() => setShowPrivacyPolicy(false)}
                    className="mt-10 w-full bg-slate-900 text-white py-4 rounded-xl font-bold hover:bg-slate-800 transition-all flex items-center justify-center gap-2"
                  >
                    হোম পেজে ফিরে যান
                  </button>
                </motion.div>
              ) : showTerms ? (
                <motion.div 
                  key="terms"
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -20 }}
                  className="bg-white rounded-2xl p-8 shadow-sm border border-slate-100"
                >
                  <div className="flex items-center gap-3 mb-8 border-b pb-6">
                    <div className="bg-red-600 p-3 rounded-2xl shadow-lg shadow-red-200">
                      <CheckCircle2 className="text-white" size={32} />
                    </div>
                    <div>
                      <h2 className="text-3xl font-black text-slate-900">ব্যবহারের শর্তাবলী</h2>
                      <p className="text-slate-500 font-bold">Terms of Use - শ্রীবরদী২১৩০</p>
                    </div>
                  </div>

                  <div className="prose prose-slate max-w-none space-y-6 text-slate-700 leading-relaxed">
                    <p className="italic text-sm text-slate-500">সর্বশেষ আপডেট: ৭ মার্চ ২০২৬</p>
                    
                    <section>
                      <h3 className="text-xl font-bold text-slate-900 mb-3">১. সাধারণ শর্তাবলী</h3>
                      <p>
                        'শ্রীবরদী২১৩০' ওয়েবসাইটটি ব্যবহার করার মাধ্যমে আপনি আমাদের শর্তাবলীর সাথে একমত পোষণ করছেন। আপনি যদি এই শর্তাবলীর কোনো অংশের সাথে একমত না হন, তবে দয়া করে ওয়েবসাইটটি ব্যবহার করা থেকে বিরত থাকুন।
                      </p>
                    </section>

                    <section>
                      <h3 className="text-xl font-bold text-slate-900 mb-3">২. কন্টেন্ট বা বিষয়বস্তু</h3>
                      <p>
                        এই ওয়েবসাইটে প্রকাশিত সকল সংবাদ, ছবি, ভিডিও এবং অন্যান্য বিষয়বস্তু 'শ্রীবরদী২১৩০'-এর সম্পদ। আমাদের অনুমতি ছাড়া কোনো কন্টেন্ট কপি বা অন্য কোথাও প্রকাশ করা আইনত দণ্ডনীয়।
                      </p>
                    </section>

                    <section>
                      <h3 className="text-xl font-bold text-slate-900 mb-3">৩. ব্যবহারকারীর আচরণ</h3>
                      <p>
                        মন্তব্য করার ক্ষেত্রে কোনো প্রকার অশ্লীল, মানহানিকর বা উসকানিমূলক ভাষা ব্যবহার করা যাবে না। আমরা যেকোনো সময় যেকোনো মন্তব্য মুছে ফেলার অধিকার রাখি।
                      </p>
                    </section>

                    <section>
                      <h3 className="text-xl font-bold text-slate-900 mb-3">৪. দায়বদ্ধতা</h3>
                      <p>
                        আমরা সংবাদের সত্যতা নিশ্চিতে সর্বোচ্চ চেষ্টা করি। তবে কোনো তথ্যের অনিচ্ছাকৃত ভুলের জন্য 'শ্রীবরদী২১৩০' কর্তৃপক্ষ দায়ী থাকবে না। তথ্যের সঠিকতা যাচাই করার দায়িত্ব ব্যবহারকারীর।
                      </p>
                    </section>

                    <section>
                      <h3 className="text-xl font-bold text-slate-900 mb-3">৫. পরিবর্তন</h3>
                      <p>
                        কর্তৃপক্ষ যেকোনো সময় এই শর্তাবলী পরিবর্তন করার অধিকার রাখে। পরিবর্তনের পর ওয়েবসাইট ব্যবহার চালিয়ে যাওয়ার অর্থ হলো আপনি নতুন শর্তাবলী মেনে নিয়েছেন।
                      </p>
                    </section>
                  </div>

                  <button 
                    onClick={() => setShowTerms(false)}
                    className="mt-10 w-full bg-slate-900 text-white py-4 rounded-xl font-bold hover:bg-slate-800 transition-all flex items-center justify-center gap-2"
                  >
                    হোম পেজে ফিরে যান
                  </button>
                </motion.div>
              ) : selectedPost ? (
                <motion.div 
                  key="detail"
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 20 }}
                  className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100"
                >
                  <button 
                    onClick={() => {
                      setSelectedPost(null);
                      window.history.pushState({}, '', '/');
                    }}
                    className="mb-6 text-red-600 font-bold flex items-center gap-1 hover:underline"
                  >
                    ← ফিরে যান
                  </button>
                  
                  <ReporterBadge reporter={selectedPost.reporter} />
                  
                  {/* JSON-LD Structured Data for SEO */}
                  <script type="application/ld+json">
                    {JSON.stringify({
                      "@context": "https://schema.org",
                      "@type": "NewsArticle",
                      "headline": selectedPost.title,
                      "image": [selectedPost.image],
                      "datePublished": new Date().toISOString(), // Simplified
                      "dateModified": new Date().toISOString(),
                      "author": [{
                        "@type": "Person",
                        "name": selectedPost.reporter.name
                      }]
                    })}
                  </script>
                  
                  <h2 className="text-2xl md:text-4xl font-black text-slate-900 mb-4 leading-tight">
                    {selectedPost.title}
                  </h2>
                  
                  <ShareButtons title={selectedPost.title} url={window.location.href} variant="small" />
                  
                  <div className="flex items-center gap-4 text-slate-500 text-sm mb-6 pb-6 border-b border-slate-100">
                    <span className="flex items-center gap-1"><Clock size={14} /> {selectedPost.date}</span>
                    <span className="flex items-center gap-1"><TrendingUp size={14} /> {toBengaliNumber(selectedPost.views)} ভিউ</span>
                    <span className="bg-red-100 text-red-600 px-2 py-0.5 rounded font-bold">{selectedPost.category}</span>
                    {selectedPost.union && (
                      <span className="bg-slate-100 text-slate-600 px-2 py-0.5 rounded font-bold flex items-center gap-1">
                        <MapPin size={12} /> {selectedPost.union}
                      </span>
                    )}
                  </div>
                  
                  <img 
                    src={selectedPost.image.startsWith('http') ? selectedPost.image : urlFor(selectedPost.image).url()} 
                    alt={selectedPost.title} 
                    className="w-full rounded-xl mb-8 shadow-lg"
                    referrerPolicy="no-referrer"
                  />
                  
                  <div className="prose prose-slate max-w-none text-base md:text-lg leading-relaxed text-slate-700">
                    <p className="font-bold text-lg md:text-xl text-slate-900 mb-4">{selectedPost.summary}</p>
                    <p>{selectedPost.content}</p>
                    <p className="mt-4">আরও অনেক তথ্য এখানে যোগ করা যেতে পারে। এটি একটি সংবাদের বিস্তারিত পাতা যা ব্যবহারকারীর অনুরোধ অনুযায়ী ডিজাইন করা হয়েছে।</p>
                  </div>

                  {/* Comment Section */}
                  <div className="mt-12 pt-12 border-t border-slate-100">
                    <div className="flex items-center gap-2 mb-8">
                      <MessageSquare className="text-red-600" />
                      <h3 className="text-2xl font-black text-slate-900">মন্তব্যসমূহ ({toBengaliNumber(selectedPost.comments.length)})</h3>
                    </div>

                    {/* Comment Form */}
                    <form onSubmit={handleCommentSubmit} className="bg-slate-50 p-6 rounded-2xl mb-10 border border-slate-200">
                      <div className="grid grid-cols-1 gap-4 mb-4">
                        <input 
                          type="text" 
                          placeholder="আপনার নাম" 
                          value={commentName}
                          onChange={(e) => setCommentName(e.target.value)}
                          className="w-full bg-white border border-slate-200 rounded-xl py-3 px-4 text-sm focus:ring-2 focus:ring-red-600 outline-none"
                          required
                        />
                        <textarea 
                          placeholder="আপনার মন্তব্য লিখুন..." 
                          value={commentText}
                          onChange={(e) => setCommentText(e.target.value)}
                          rows={4}
                          className="w-full bg-white border border-slate-200 rounded-xl py-3 px-4 text-sm focus:ring-2 focus:ring-red-600 outline-none resize-none"
                          required
                        ></textarea>
                      </div>
                      <button 
                        type="submit"
                        className="bg-red-600 text-white px-6 py-3 rounded-xl font-bold hover:bg-red-700 transition-colors flex items-center gap-2"
                      >
                        <Send size={18} /> মন্তব্য করুন
                      </button>
                    </form>

                    {/* Comments List */}
                    <div className="space-y-6">
                      {selectedPost.comments.length > 0 ? (
                        selectedPost.comments.map(comment => (
                          <div key={comment.id} className="flex gap-4 p-4 rounded-xl border border-slate-100 hover:bg-slate-50 transition-colors">
                            <div className="w-10 h-10 rounded-full bg-slate-200 flex items-center justify-center text-slate-500 shrink-0">
                              <User size={20} />
                            </div>
                            <div>
                              <div className="flex items-center gap-2 mb-1">
                                <h4 className="font-bold text-slate-900">{comment.userName}</h4>
                                <span className="text-xs text-slate-400">• {comment.date}</span>
                              </div>
                              <p className="text-slate-600 text-sm leading-relaxed">{comment.text}</p>
                            </div>
                          </div>
                        ))
                      ) : (
                        <p className="text-center text-slate-400 py-10 italic">এখনও কোনো মন্তব্য করা হয়নি। প্রথম মন্তব্যটি আপনিই করুন!</p>
                      )}
                    </div>
                  </div>

                  {/* Related News Section */}
                  <div className="mt-12 pt-12 border-t border-slate-100">
                    <div className="flex items-center gap-2 mb-8 border-l-4 border-red-600 pl-3">
                      <h3 className="text-2xl font-black text-slate-900">সম্পর্কিত সংবাদ</h3>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      {newsPosts
                        .filter(p => p.category === selectedPost.category && p.id !== selectedPost.id)
                        .slice(0, 4)
                        .map(post => (
                          <NewsCard key={post.id} post={post} onClick={() => handlePostClick(post)} />
                        ))}
                    </div>
                  </div>
                </motion.div>
              ) : (
                <motion.div 
                  key="grid"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="grid grid-cols-1 md:grid-cols-2 gap-6"
                >
                  {mainNews.map(post => (
                    <NewsCard key={post.id} post={post} onClick={() => handlePostClick(post)} />
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Right Column: Sidebar */}
          <aside className="lg:col-span-4 space-y-8">
            
            {/* Top Posts */}
            <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100">
              <div className="flex items-center gap-2 mb-6 border-l-4 border-red-600 pl-3">
                <h3 className="text-xl font-black text-slate-900">টপ পোস্ট</h3>
              </div>
              <div className="space-y-6">
                {topPosts.map((post, i) => (
                  <div 
                    key={post.id} 
                    className="flex gap-4 group cursor-pointer"
                    onClick={() => handlePostClick(post)}
                  >
                    <div className="text-3xl font-black text-slate-200 group-hover:text-red-600 transition-colors">
                      {toBengaliNumber(i + 1)}
                    </div>
                    <div>
                      <h4 className="font-bold text-slate-800 group-hover:text-red-600 transition-colors line-clamp-2 leading-snug">
                        {post.title}
                      </h4>
                      <div className="flex items-center gap-2 mt-1 text-xs text-slate-400">
                        <TrendingUp size={12} /> {toBengaliNumber(post.views)} ভিউ
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Poster Ad */}
            <div className="bg-slate-200 rounded-2xl aspect-[4/5] flex items-center justify-center text-slate-400 font-bold relative overflow-hidden shadow-inner">
              <img 
                src="https://picsum.photos/seed/ad2/400/500" 
                alt="Poster Ad" 
                className="absolute inset-0 w-full h-full object-cover opacity-60"
                referrerPolicy="no-referrer"
              />
              <div className="relative z-10 bg-white/90 p-4 rounded-xl text-center border border-slate-300">
                <p className="text-slate-800">বিজ্ঞাপন (sribordi2130@gmail.com)</p>
                <p className="text-xs">৩০০x২৫০</p>
              </div>
            </div>

            {/* Categories */}
            <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100">
              <div className="flex items-center justify-between mb-6 border-l-4 border-red-600 pl-3">
                <h3 className="text-xl font-black text-slate-900">ক্যাটাগরি</h3>
              </div>
              <div className="flex flex-wrap gap-2">
                {CATEGORIES.filter(cat => !SREEBARDI_UNIONS.includes(cat)).map(cat => (
                  <button 
                    key={cat}
                    onClick={() => {
                      setSelectedCategory(cat);
                      setSelectedPost(null);
                      setShowAboutUs(false);
                      setShowPrivacyPolicy(false);
                      setShowTerms(false);
                      window.history.pushState({}, '', '/');
                    }}
                    className={`px-4 py-2 rounded-xl transition-all text-sm font-bold ${
                      selectedCategory === cat 
                        ? 'bg-red-600 text-white' 
                        : 'bg-slate-50 text-slate-700 hover:bg-red-600 hover:text-white'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            {/* Unions as Categories */}
            <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100">
              <div className="flex items-center justify-between mb-6 border-l-4 border-red-600 pl-3">
                <h3 className="text-xl font-black text-slate-900">ইউনিয়ন</h3>
                {selectedCategory && (
                  <button 
                    onClick={() => setSelectedCategory(null)}
                    className="text-xs text-red-600 font-bold hover:underline"
                  >
                    সব দেখুন
                  </button>
                )}
              </div>
              <div className="grid grid-cols-2 gap-2">
                {SREEBARDI_UNIONS.map(union => (
                  <button 
                    key={union}
                    onClick={() => {
                      setSelectedCategory(union);
                      setSelectedPost(null);
                      setShowAboutUs(false);
                      setShowPrivacyPolicy(false);
                      setShowTerms(false);
                      window.history.pushState({}, '', '/');
                    }}
                    className={`flex items-center justify-between p-3 rounded-xl transition-all text-sm font-bold group ${
                      selectedCategory === union 
                        ? 'bg-red-600 text-white' 
                        : 'bg-slate-50 text-slate-700 hover:bg-red-600 hover:text-white'
                    }`}
                  >
                    {union}
                    <ChevronRight size={14} className={`transition-opacity ${selectedCategory === union ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'}`} />
                  </button>
                ))}
              </div>
            </div>

            {/* Newsletter / Search */}
            <div className="bg-slate-900 rounded-2xl p-6 text-white">
              <h3 className="text-lg font-bold mb-4">সংবাদ খুঁজুন</h3>
              <div className="relative">
                <input 
                  type="text" 
                  placeholder="এখানে লিখুন..." 
                  className="w-full bg-slate-800 border-none rounded-xl py-3 pl-4 pr-10 text-sm focus:ring-2 focus:ring-red-600 outline-none"
                />
                <Search className="absolute right-3 top-3 text-slate-500" size={18} />
              </div>
            </div>

          </aside>
        </div>
      </main>

      {/* Footer */}
      <footer className="bg-slate-950 text-slate-400 py-16 px-4 mt-12 border-t border-slate-900">
        <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-12">
          <div className="col-span-1 md:col-span-2">
            <div className="flex items-center gap-3 mb-6">
              <div className="bg-red-600 p-2 rounded-lg">
                <Radio className="text-white" size={24} />
              </div>
              <h2 className="text-2xl font-black tracking-tighter text-white">শ্রীবরদী<span className="text-red-600">২১৩০</span></h2>
            </div>
            <p className="text-slate-400 max-w-md leading-relaxed">
              আমরা সবসময় চেষ্টা করি সঠিক এবং বস্তুনিষ্ঠ সংবাদ আপনাদের কাছে পৌঁছে দিতে। আমাদের সাথে থাকার জন্য ধন্যবাদ। সত্যের সন্ধানে আমরা অবিচল।
            </p>
          </div>
          <div>
            <h4 className="font-bold text-white mb-6 uppercase tracking-wider text-sm">লিঙ্কসমূহ</h4>
            <ul className="space-y-3 text-sm">
              <li>
                <button 
                  onClick={() => {
                    setShowAboutUs(true);
                    setShowPrivacyPolicy(false);
                    setShowTerms(false);
                    setSelectedPost(null);
                    setSelectedCategory(null);
                    window.history.pushState({}, '', '/');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="hover:text-red-500 transition-colors cursor-pointer"
                >
                  আমাদের সম্পর্কে
                </button>
              </li>
              <li>
                <button 
                  onClick={() => {
                    setShowPrivacyPolicy(true);
                    setShowAboutUs(false);
                    setShowTerms(false);
                    setSelectedPost(null);
                    setSelectedCategory(null);
                    window.history.pushState({}, '', '/');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="hover:text-red-600 transition-colors cursor-pointer"
                >
                  গোপনীয়তা নীতি
                </button>
              </li>
              <li>
                <button 
                  onClick={() => {
                    setShowTerms(true);
                    setShowPrivacyPolicy(false);
                    setShowAboutUs(false);
                    setSelectedPost(null);
                    setSelectedCategory(null);
                    window.history.pushState({}, '', '/');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="hover:text-red-600 transition-colors cursor-pointer"
                >
                  ব্যবহারের শর্তাবলী
                </button>
              </li>
              <li><a href="mailto:sribordi2130@gmail.com" className="hover:text-red-600 transition-colors">বিজ্ঞাপন (sribordi2130@gmail.com)</a></li>
            </ul>
          </div>
        </div>
        <div className="max-w-7xl mx-auto mt-16 pt-8 border-t border-slate-900 text-center text-slate-500 text-xs">
          © ২০২৬ শ্রীবরদী২১৩০। সর্বস্বত্ব সংরক্ষিত।
        </div>
      </footer>
    </ErrorBoundary>
  );
}
