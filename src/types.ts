/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface Reporter {
  id: string;
  name: string;
  image: string;
  designation: string;
  location: string;
  facebookId: string;
  mobile: string;
}

export interface Comment {
  id: string;
  userName: string;
  text: string;
  date: string;
}

export interface NewsPost {
  id: string;
  title: string;
  summary: string;
  content: string;
  image: string;
  category: string;
  views: number;
  date: string;
  reporter: Reporter;
  comments: Comment[];
}

export const CATEGORIES = [
  "জাতীয়", "রাজনীতি", "আন্তর্জাতিক", "খেলাধুলা", "বিনোদন", "প্রযুক্তি", "জীবনযাত্রা", "অর্থনীতি"
];

export const MOCK_REPORTER: Reporter = {
  id: "1",
  name: "আব্দুর রহমান",
  image: "https://picsum.photos/seed/reporter1/200/200",
  designation: "সিনিয়র রিপোর্টার",
  location: "ঢাকা, বাংলাদেশ",
  facebookId: "rahman.news",
  mobile: "০১৭০০-০০০০০০"
};

export const MOCK_NEWS: NewsPost[] = Array.from({ length: 25 }).map((_, i) => ({
  id: `${i + 1}`,
  title: `বাংলা নিউজের শিরোনাম ${i + 1} - আজকের বিশেষ সংবাদ`,
  summary: "এটি একটি সংক্ষিপ্ত সংবাদ সারসংক্ষেপ যা পাঠকদের সংবাদের মূল বিষয়বস্তু সম্পর্কে ধারণা দেবে।",
  content: "বিস্তারিত সংবাদের অংশ এখানে থাকবে। এটি একটি ডামি টেক্সট যা নিউজ পোর্টালের লেআউট পরীক্ষার জন্য ব্যবহার করা হচ্ছে।",
  image: `https://picsum.photos/seed/news${i + 1}/800/450`,
  category: CATEGORIES[i % CATEGORIES.length],
  views: Math.floor(Math.random() * 5000),
  date: "২২ ফেব্রুয়ারি ২০২৬",
  reporter: MOCK_REPORTER,
  comments: [
    { id: 'c1', userName: 'করিম শেখ', text: 'খুবই গুরুত্বপূর্ণ সংবাদ।', date: '২২ ফেব্রুয়ারি ২০২৬' },
    { id: 'c2', userName: 'রহিমা বেগম', text: 'ধন্যবাদ এই তথ্যটি শেয়ার করার জন্য।', date: '২২ ফেব্রুয়ারি ২০২৬' }
  ]
}));
