import React from 'react'
import { motion } from 'framer-motion'
import { useInView } from 'framer-motion'
import { useRef } from 'react'
import { PlayCircle, FileText, Gift, Star, BarChart, Download } from 'lucide-react'

const Features = () => {
  const ref = useRef(null)
  const isInView = useInView(ref, { once: true, margin: '-100px' })

  const features = [
    {
      icon: PlayCircle,
      title: 'Video Courses',
      description: 'Comprehensive video lectures for Physics, Chemistry, and Mathematics with progress tracking.',
      color: '#4E87FF',
    },
    {
      icon: FileText,
      title: 'PDF Notes',
      description: 'Download and read study materials with zoom controls for better learning experience.',
      color: '#10B981',
    },
    {
      icon: Gift,
      title: 'Free Resources',
      description: 'Access free PDFs and courses to enhance your learning without any cost.',
      color: '#F59E0B',
    },
    {
      icon: Star,
      title: 'Reviews & Ratings',
      description: 'Read student reviews and share your learning experience with the community.',
      color: '#EF4444',
    },
    {
      icon: BarChart,
      title: 'Progress Tracking',
      description: 'Monitor your learning progress with detailed reports and analytics.',
      color: '#8B5CF6',
    },
    {
      icon: Download,
      title: 'Offline Access',
      description: 'Download courses and PDFs for offline learning anytime, anywhere.',
      color: '#06B6D4',
    },
  ]

  return (
    <section id="features" className="features" ref={ref}>
      <div className="container">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={isInView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.6 }}
          className="section-header"
        >
          <h2 className="section-title">Powerful Features</h2>
          <p className="section-description">
            Everything you need for effective learning in one place
          </p>
        </motion.div>

        <div className="features-grid">
          {features.map((feature, index) => {
            const Icon = feature.icon
            return (
              <motion.div
                key={feature.title}
                initial={{ opacity: 0, y: 50 }}
                animate={isInView ? { opacity: 1, y: 0 } : {}}
                transition={{ duration: 0.6, delay: index * 0.1 }}
                whileHover={{
                  y: -10,
                  scale: 1.02,
                  boxShadow: `0 0 30px ${feature.color}40`,
                  borderColor: feature.color,
                }}
                className="feature-card"
                style={{
                  borderWidth: '2px',
                  borderStyle: 'solid',
                  borderColor: `${feature.color}40`,
                }}
              >
                <motion.div
                  className="feature-icon-wrapper"
                  style={{ backgroundColor: `${feature.color}15` }}
                  whileHover={{ rotate: 360 }}
                  animate={{
                    boxShadow: [
                      `0 0 10px ${feature.color}30`,
                      `0 0 20px ${feature.color}50`,
                      `0 0 10px ${feature.color}30`,
                    ],
                  }}
                  transition={{
                    rotate: { duration: 0.6 },
                    boxShadow: {
                      duration: 2,
                      repeat: Infinity,
                      ease: 'easeInOut',
                    },
                  }}
                >
                  <Icon size={32} color={feature.color} />
                </motion.div>
                <h3 className="feature-title">{feature.title}</h3>
                <p className="feature-description">{feature.description}</p>
              </motion.div>
            )
          })}
        </div>
      </div>
    </section>
  )
}

export default Features
