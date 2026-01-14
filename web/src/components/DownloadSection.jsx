import React from 'react'
import { motion } from 'framer-motion'
import { useInView } from 'framer-motion'
import { useRef } from 'react'
import { Download, Smartphone, CheckCircle } from 'lucide-react'

const DownloadSection = () => {
  const ref = useRef(null)
  const isInView = useInView(ref, { once: true, margin: '-100px' })

  const features = [
    'AI-Powered Learning Assistant',
    '500+ Video Courses',
    'Interactive PDF Notes',
    'Progress Tracking',
    'Offline Access',
    'Free Resources Available',
  ]

  return (
    <section id="download" className="download-section" ref={ref}>
      <motion.div
        className="download-background"
        animate={{
          backgroundPosition: ['0% 0%', '100% 100%'],
        }}
        transition={{
          duration: 20,
          repeat: Infinity,
          repeatType: 'reverse',
        }}
      />
      <div className="container">
        <div className="download-content">
          <motion.div
            initial={{ opacity: 0, x: -50 }}
            animate={isInView ? { opacity: 1, x: 0 } : {}}
            transition={{ duration: 0.8 }}
            className="download-text"
          >
            <motion.div
              className="download-badge"
              animate={{ scale: [1, 1.1, 1] }}
              transition={{ duration: 2, repeat: Infinity }}
            >
              <Smartphone size={20} />
              <span>Available Now</span>
            </motion.div>
            <h2 className="download-title">
              Start Learning
              <span className="gradient-text"> Today</span>
            </h2>
            <p className="download-description">
              Download the SSV Classes app and transform your learning
              experience with AI-powered features and comprehensive course
              materials.
            </p>

            <div className="download-features">
              {features.map((feature, index) => (
                <motion.div
                  key={feature}
                  initial={{ opacity: 0, x: -20 }}
                  animate={isInView ? { opacity: 1, x: 0 } : {}}
                  transition={{ duration: 0.5, delay: index * 0.1 }}
                  className="download-feature-item"
                >
                  <CheckCircle size={20} color="white" />
                  <span>{feature}</span>
                </motion.div>
              ))}
            </div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={isInView ? { opacity: 1, y: 0 } : {}}
              transition={{ duration: 0.8, delay: 0.6 }}
              className="download-buttons"
            >
              <motion.a
                href="https://play.google.com/store/apps/details?id=com.ssv.classes"
                target="_blank"
                rel="noopener noreferrer"
                className="download-btn"
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
              >
                <Download size={24} />
                <div>
                  <div className="download-btn-label">Download on</div>
                  <div className="download-btn-platform">Google Play</div>
                </div>
              </motion.a>
              <motion.a
                href="https://apps.apple.com/app/ssv-classes"
                target="_blank"
                rel="noopener noreferrer"
                className="download-btn"
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
              >
                <Download size={24} />
                <div>
                  <div className="download-btn-label">Download on</div>
                  <div className="download-btn-platform">App Store</div>
                </div>
              </motion.a>
            </motion.div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, x: 50, rotate: -10 }}
            animate={isInView ? { opacity: 1, x: 0, rotate: 0 } : {}}
            transition={{ duration: 0.8, delay: 0.3 }}
            className="download-visual"
          >
            <motion.div
              className="logo-square"
              animate={{
                y: [0, -20, 0],
              }}
              transition={{
                duration: 3,
                repeat: Infinity,
                ease: 'easeInOut',
              }}
            >
              <img src="/ssv.jpg" alt="Shree Siddhivinayak Logo" className="logo-square-img" />
            </motion.div>
          </motion.div>
        </div>
      </div>
    </section>
  )
}

export default DownloadSection
