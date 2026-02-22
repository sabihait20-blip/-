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
  ChevronRight
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { MOCK_NEWS, CATEGORIES, NewsPost, Reporter } from './types';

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

const ReporterBadge = ({ reporter }: { reporter: Reporter }) => (
  <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 flex flex-col sm:flex-row items-center gap-4 mb-6 shadow-sm">
    <img 
      src={reporter.image} 
      alt={reporter.name} 
      className="w-20 h-20 rounded-full object-cover border-2 border-red-500 p-0.5"
      referrerPolicy="no-referrer"
    />
    <div className="flex-1 text-center sm:text-left">
      <h4 className="text-xl font-bold text-slate-800">{reporter.name}</h4>
      <p className="text-red-600 font-medium text-sm">{reporter.designation}</p>
      <div className="flex flex-wrap justify-center sm:justify-start gap-4 mt-2 text-slate-600 text-sm">
        <span className="flex items-center gap-1"><MapPin size={14} /> {reporter.location}</span>
        <span className="flex items-center gap-1"><Facebook size={14} /> {reporter.facebookId}</span>
        <span className="flex items-center gap-1"><Phone size={14} /> {reporter.mobile}</span>
      </div>
    </div>
    <div className="bg-red-600 text-white px-4 py-1 rounded-full text-xs font-bold uppercase tracking-wider">
      সংবাদদাতা
    </div>
  </div>
);

const NewsCard = ({ post, onClick }: { post: NewsPost; onClick: () => void }) => (
  <motion.div 
    whileHover={{ y: -5 }}
    className="bg-white rounded-xl overflow-hidden shadow-sm border border-slate-100 cursor-pointer group"
    onClick={onClick}
  >
    <div className="relative aspect-video overflow-hidden">
      <img 
        src={post.image} 
        alt={post.title} 
        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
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
        <span className="flex items-center gap-1"><Clock size={12} /> {post.date}</span>
        <span className="flex items-center gap-1"><TrendingUp size={12} /> {toBengaliNumber(post.views)} ভিউ</span>
      </div>
    </div>
  </motion.div>
);

export default function App() {
  const [selectedPost, setSelectedPost] = useState<NewsPost | null>(null);
  const [currentTime, setCurrentTime] = useState(getBengaliDate());

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(getBengaliDate()), 1000);
    return () => clearInterval(timer);
  }, []);

  const topPosts = [...MOCK_NEWS].sort((a, b) => b.views - a.views).slice(0, 5);
  const mainNews = MOCK_NEWS.slice(0, 20);

  return (
    <div className="min-h-screen bg-slate-50 font-sans text-slate-900">
      {/* Top Bar */}
      <div className="bg-slate-900 text-white py-2 text-sm px-4">
        <div className="max-w-7xl mx-auto flex justify-between items-center">
          <div className="flex items-center gap-2">
            <Clock size={14} className="text-red-500" />
            <span>{currentTime}</span>
          </div>
          <div className="hidden md:flex gap-4">
            <a href="#" className="hover:text-red-500 transition-colors">আর্কাইভ</a>
            <a href="#" className="hover:text-red-500 transition-colors">বিজ্ঞাপন</a>
            <a href="#" className="hover:text-red-500 transition-colors">যোগাযোগ</a>
          </div>
        </div>
      </div>

      {/* Header */}
      <header className="bg-white border-b border-slate-200 py-6 px-4">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-center gap-6">
          <div className="flex items-center gap-3 cursor-pointer" onClick={() => setSelectedPost(null)}>
            <div className="bg-red-600 p-2 rounded-lg">
              <Radio className="text-white animate-pulse" size={32} />
            </div>
            <div>
              <h1 className="text-3xl font-black tracking-tighter text-slate-900">বাংলার<span className="text-red-600">খবর</span></h1>
              <p className="text-xs text-slate-500 font-bold uppercase tracking-widest">সত্যের সন্ধানে প্রতিদিন</p>
            </div>
          </div>
          
          {/* Ad Banner */}
          <div className="w-full md:w-[728px] h-[90px] bg-slate-100 rounded border border-slate-200 flex items-center justify-center text-slate-400 text-sm font-medium relative overflow-hidden">
            <img 
              src="https://picsum.photos/seed/ad1/728/90" 
              alt="Ad Banner" 
              className="absolute inset-0 w-full h-full object-cover opacity-50"
              referrerPolicy="no-referrer"
            />
            <span className="relative z-10 bg-white/80 px-4 py-1 rounded">বিজ্ঞাপন ব্যানার (৭২৮x৯০)</span>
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
            {MOCK_NEWS.slice(0, 5).map((n, i) => (
              <span key={i} className="mx-8 cursor-pointer hover:underline" onClick={() => setSelectedPost(n)}>
                • {n.title}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto py-8 px-4">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          
          {/* Left Column: News Grid or Post Detail */}
          <div className="lg:col-span-8">
            <AnimatePresence mode="wait">
              {selectedPost ? (
                <motion.div 
                  key="detail"
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 20 }}
                  className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100"
                >
                  <button 
                    onClick={() => setSelectedPost(null)}
                    className="mb-6 text-red-600 font-bold flex items-center gap-1 hover:underline"
                  >
                    ← ফিরে যান
                  </button>
                  
                  <ReporterBadge reporter={selectedPost.reporter} />
                  
                  <h2 className="text-3xl md:text-4xl font-black text-slate-900 mb-4 leading-tight">
                    {selectedPost.title}
                  </h2>
                  
                  <div className="flex items-center gap-4 text-slate-500 text-sm mb-6 pb-6 border-b border-slate-100">
                    <span className="flex items-center gap-1"><Clock size={14} /> {selectedPost.date}</span>
                    <span className="flex items-center gap-1"><TrendingUp size={14} /> {toBengaliNumber(selectedPost.views)} ভিউ</span>
                    <span className="bg-red-100 text-red-600 px-2 py-0.5 rounded font-bold">{selectedPost.category}</span>
                  </div>
                  
                  <img 
                    src={selectedPost.image} 
                    alt={selectedPost.title} 
                    className="w-full rounded-xl mb-8 shadow-lg"
                    referrerPolicy="no-referrer"
                  />
                  
                  <div className="prose prose-slate max-w-none text-lg leading-relaxed text-slate-700">
                    <p className="font-bold text-xl text-slate-900 mb-4">{selectedPost.summary}</p>
                    <p>{selectedPost.content}</p>
                    <p className="mt-4">আরও অনেক তথ্য এখানে যোগ করা যেতে পারে। এটি একটি সংবাদের বিস্তারিত পাতা যা ব্যবহারকারীর অনুরোধ অনুযায়ী ডিজাইন করা হয়েছে।</p>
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
                    <NewsCard key={post.id} post={post} onClick={() => setSelectedPost(post)} />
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
                    onClick={() => setSelectedPost(post)}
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
                <p className="text-slate-800">বিজ্ঞাপন বক্স</p>
                <p className="text-xs">৩০০x২৫০</p>
              </div>
            </div>

            {/* Categories */}
            <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100">
              <div className="flex items-center gap-2 mb-6 border-l-4 border-red-600 pl-3">
                <h3 className="text-xl font-black text-slate-900">ক্যাটাগরি</h3>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {CATEGORIES.map(cat => (
                  <button 
                    key={cat}
                    className="flex items-center justify-between p-3 rounded-xl bg-slate-50 hover:bg-red-600 hover:text-white transition-all text-sm font-bold text-slate-700 group"
                  >
                    {cat}
                    <ChevronRight size={14} className="opacity-0 group-hover:opacity-100 transition-opacity" />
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
      <footer className="bg-white border-t border-slate-200 py-12 px-4 mt-12">
        <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-4 gap-12">
          <div className="col-span-1 md:col-span-2">
            <div className="flex items-center gap-3 mb-6">
              <div className="bg-red-600 p-2 rounded-lg">
                <Radio className="text-white" size={24} />
              </div>
              <h2 className="text-2xl font-black tracking-tighter text-slate-900">বাংলার<span className="text-red-600">খবর</span></h2>
            </div>
            <p className="text-slate-500 max-w-md">
              আমরা সবসময় চেষ্টা করি সঠিক এবং বস্তুনিষ্ঠ সংবাদ আপনাদের কাছে পৌঁছে দিতে। আমাদের সাথে থাকার জন্য ধন্যবাদ।
            </p>
          </div>
          <div>
            <h4 className="font-bold text-slate-900 mb-4">লিঙ্কসমূহ</h4>
            <ul className="space-y-2 text-slate-500 text-sm">
              <li><a href="#" className="hover:text-red-600">আমাদের সম্পর্কে</a></li>
              <li><a href="#" className="hover:text-red-600">গোপনীয়তা নীতি</a></li>
              <li><a href="#" className="hover:text-red-600">ব্যবহারের শর্তাবলী</a></li>
            </ul>
          </div>
          <div>
            <h4 className="font-bold text-slate-900 mb-4">যোগাযোগ</h4>
            <ul className="space-y-2 text-slate-500 text-sm">
              <li className="flex items-center gap-2"><MapPin size={14} /> ঢাকা, বাংলাদেশ</li>
              <li className="flex items-center gap-2"><Phone size={14} /> ০১৭০০-০০০০০০</li>
              <li className="flex items-center gap-2"><Facebook size={14} /> fb.com/banglarkhobor</li>
            </ul>
          </div>
        </div>
        <div className="max-w-7xl mx-auto mt-12 pt-8 border-t border-slate-100 text-center text-slate-400 text-xs">
          © ২০২৬ বাংলার খবর। সর্বস্বত্ব সংরক্ষিত।
        </div>
      </footer>
    </div>
  );
}
