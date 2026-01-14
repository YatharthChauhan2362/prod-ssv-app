import React from 'react'
import { motion } from 'framer-motion'
import { useInView } from 'framer-motion'
import { useRef } from 'react'
import { Sparkles, MessageSquare, Calendar, CheckCircle, Target, Clock } from 'lucide-react'

const AISection = () => {
  const ref = useRef(null)
  const isInView = useInView(ref, { once: true, margin: '-100px' })

  const aiFeatures = [
    {
      icon: MessageSquare,
      title: 'AI Chatbot',
      description: 'Get instant answers to your study questions. Ask about concepts, get explanations, and receive personalized learning guidance.',
      gradient: 'from-blue-500 to-blue-600',
    },
    {
      icon: Calendar,
      title: 'Study Plan Generator',
      description: 'Create personalized study plans based on your exam date, progress, and learning preferences. Get weekly and daily schedules.',
      gradient: 'from-purple-500 to-purple-600',
    },
  ]

  return (
    <section id="ai" className="ai-section" ref={ref}>
      <div className="container">
        <div className="ai-features-grid">
          {aiFeatures.map((feature, index) => {
            const Icon = feature.icon
            return (
              <motion.div
                key={feature.title}
                initial={{ opacity: 0, x: index % 2 === 0 ? -50 : 50 }}
                animate={isInView ? {
                  opacity: 1,
                  x: 0,
                  borderColor: [
                    'rgba(78, 135, 255, 0.3)',
                    'rgba(78, 135, 255, 0.6)',
                    'rgba(78, 135, 255, 0.3)',
                  ],
                } : {}}
                transition={{
                  duration: 0.8,
                  delay: index * 0.2,
                  borderColor: {
                    duration: 3,
                    repeat: Infinity,
                    ease: 'easeInOut',
                  },
                }}
                whileHover={{
                  scale: 1.05,
                  y: -10,
                  borderColor: '#4E87FF',
                  boxShadow: '0 0 30px rgba(78, 135, 255, 0.4)',
                }}
                className="ai-feature-card"
                style={{
                  borderWidth: '2px',
                  borderStyle: 'solid',
                  borderColor: 'rgba(78, 135, 255, 0.3)',
                }}
              >
                <motion.div
                  className="ai-icon-wrapper"
                  animate={{
                    boxShadow: [
                      '0 0 20px rgba(78, 135, 255, 0.3)',
                      '0 0 40px rgba(78, 135, 255, 0.5)',
                      '0 0 20px rgba(78, 135, 255, 0.3)',
                    ],
                  }}
                  transition={{ duration: 2, repeat: Infinity }}
                >
                  <Icon size={40} color="#4E87FF" />
                </motion.div>
                <h3 className="ai-feature-title">{feature.title}</h3>
                <p className="ai-feature-description">{feature.description}</p>
                <motion.div
                  className="ai-feature-highlight"
                  initial={{ width: 0 }}
                  animate={isInView ? { width: '100%' } : {}}
                  transition={{ duration: 0.8, delay: 0.5 + index * 0.2 }}
                />
              </motion.div>
            )
          })}
        </div>

        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={isInView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.8, delay: 0.6 }}
          className="ai-benefits"
        >
          <div className="ai-benefit-item">
            <CheckCircle size={24} color="#10B981" />
            <span>Instant Responses</span>
          </div>
          <div className="ai-benefit-item">
            <Target size={24} color="#4E87FF" />
            <span>Personalized Learning</span>
          </div>
          <div className="ai-benefit-item">
            <Clock size={24} color="#F59E0B" />
            <span>24/7 Available</span>
          </div>
        </motion.div>
      </div>
    </section>
  )
}

export default AISection
