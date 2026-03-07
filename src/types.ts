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
  union?: string;
  views: number;
  date: string;
  reporter: Reporter;
  comments: Comment[];
}

export const CATEGORIES = [
  "বিজ্ঞান",
  "সিংগাবরুণা",
  "রানীশিমুল",
  "কাকিলাকুড়া",
  "তঁতিহাটি",
  "গোসাইপুর",
  "শ্রীবরদী সদর",
  "শ্রীবরদী পৌরসভা",
  "ভেলুয়া",
  "কুরুয়া",
  "খড়িয়া কাজিরচর",
  "গড়জরিপা"
];

export const SREEBARDI_UNIONS = [
  "সিংগাবরুণা",
  "রানীশিমুল",
  "কাকিলাকুড়া",
  "তঁতিহাটি",
  "গোসাইপুর",
  "শ্রীবরদী সদর",
  "শ্রীবরদী পৌরসভা",
  "ভেলুয়া",
  "কুরুয়া",
  "খড়িয়া কাজিরচর",
  "গড়জরিপা"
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

export const MOCK_NEWS: NewsPost[] = [
  {
    id: "sci-1",
    title: "মহাকাশ গবেষণায় নতুন দিগন্ত: মঙ্গল গ্রহে পানির সন্ধান",
    summary: "বিজ্ঞানীরা মঙ্গল গ্রহের পৃষ্ঠতলে তরল পানির অস্তিত্বের জোরালো প্রমাণ পেয়েছেন, যা প্রাণের অস্তিত্বের সম্ভাবনাকে আরও বাড়িয়ে দিয়েছে।",
    content: "নাসা এবং ইউরোপীয় মহাকাশ সংস্থার যৌথ গবেষণায় মঙ্গল গ্রহের দক্ষিণ মেরুর কাছে বরফের স্তরের নিচে বিশাল এক জলাধারের সন্ধান পাওয়া গেছে। এই আবিষ্কারটি মহাকাশ বিজ্ঞানের ইতিহাসে একটি মাইলফলক হিসেবে বিবেচিত হচ্ছে। বিজ্ঞানীরা মনে করছেন, এই পানি যদি সত্যিই তরল অবস্থায় থাকে, তবে সেখানে অণুজীবের অস্তিত্ব থাকা অসম্ভব নয়। আগামী কয়েক বছরের মধ্যে আরও উন্নত রোভার পাঠিয়ে এই এলাকাটি পরীক্ষা করা হবে।",
    image: "https://picsum.photos/seed/science1/800/450",
    category: "বিজ্ঞান",
    views: 1250,
    date: "৭ মার্চ ২০২৬",
    reporter: MOCK_REPORTER,
    comments: []
  },
  ...Array.from({ length: 24 }).map((_, i) => ({
    id: `${i + 1}`,
    title: `বাংলা নিউজের শিরোনাম ${i + 1} - আজকের বিশেষ সংবাদ`,
    summary: "এটি একটি সংক্ষিপ্ত সংবাদ সারসংক্ষেপ যা পাঠকদের সংবাদের মূল বিষয়বস্তু সম্পর্কে ধারণা দেবে।",
    content: "বিস্তারিত সংবাদের অংশ এখানে থাকবে। এটি একটি ডামি টেক্সট যা নিউজ পোর্টালের লেআউট পরীক্ষার জন্য ব্যবহার করা হচ্ছে।",
    image: `https://picsum.photos/seed/news${i + 1}/800/450`,
    category: CATEGORIES[(i % (CATEGORIES.length - 1)) + 1],
    views: Math.floor(Math.random() * 5000),
    date: "২২ ফেব্রুয়ারি ২০২৬",
    reporter: MOCK_REPORTER,
    comments: [
      { id: 'c1', userName: 'করিম শেখ', text: 'খুবই গুরুত্বপূর্ণ সংবাদ।', date: '২২ ফেব্রুয়ারি ২০২৬' },
      { id: 'c2', userName: 'রহিমা বেগম', text: 'ধন্যবাদ এই তথ্যটি শেয়ার করার জন্য।', date: '২২ ফেব্রুয়ারি ২০২৬' }
    ]
  }))
];
