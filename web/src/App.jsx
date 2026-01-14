import React from 'react'
import { motion } from 'framer-motion'
import Hero from './components/Hero'
import Features from './components/Features'
import AISection from './components/AISection'
import CoursesSection from './components/CoursesSection'
import ReviewsSection from './components/ReviewsSection'
import DownloadSection from './components/DownloadSection'
import Footer from './components/Footer'
import Navbar from './components/Navbar'
import './App.css'

function App() {
  return (
    <div className="app">
      <Navbar />
      <Hero />
      <Features />
      <AISection />
      <CoursesSection />
      <ReviewsSection />
      <DownloadSection />
      <Footer />
    </div>
  )
}

export default App
