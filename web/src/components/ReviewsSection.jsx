import React from 'react'
import { motion } from 'framer-motion'
import { useInView } from 'framer-motion'
import { useRef } from 'react'
import { Star, Quote } from 'lucide-react'

const ReviewsSection = () => {
  const ref = useRef(null)
  const isInView = useInView(ref, { once: true, margin: '-100px' })

  const reviews = [
    {
      name: 'Rajesh Kumar',
      rating: 5,
      text: 'Amazing app! The AI chatbot helps me understand difficult concepts instantly. Highly recommended!',
      subject: 'Physics',
    },
    {
      name: 'Priya Sharma',
      rating: 5,
      text: 'The study plan generator is a game-changer. It helped me organize my NEET preparation perfectly.',
      subject: 'Chemistry',
    },
    {
      name: 'Amit Patel',
      rating: 5,
      text: 'Best learning app I have used. Video quality is excellent and PDFs are very helpful for revision.',
      subject: 'Mathematics',
    },
  ]

  return (
    <section id="reviews" className="reviews-section" ref={ref}>
      <div className="container">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={isInView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.6 }}
          className="section-header"
        >
          <h2 className="section-title">What Students Say</h2>
          <p className="section-description">
            Join thousands of satisfied students who are achieving their goals
          </p>
        </motion.div>

        <div className="reviews-grid">
          {reviews.map((review, index) => (
            <motion.div
              key={review.name}
              initial={{ opacity: 0, y: 50 }}
              animate={isInView ? {
                opacity: 1,
                y: 0,
                borderColor: [
                  'rgba(78, 135, 255, 0.2)',
                  'rgba(78, 135, 255, 0.5)',
                  'rgba(78, 135, 255, 0.2)',
                ],
              } : {}}
              transition={{
                duration: 0.6,
                delay: index * 0.2,
                borderColor: {
                  duration: 3,
                  repeat: Infinity,
                  ease: 'easeInOut',
                },
              }}
              whileHover={{
                y: -10,
                scale: 1.02,
                borderColor: '#4E87FF',
                boxShadow: '0 0 30px rgba(78, 135, 255, 0.3)',
              }}
              className="review-card"
              style={{
                borderWidth: '2px',
                borderStyle: 'solid',
                borderColor: 'rgba(78, 135, 255, 0.2)',
              }}
            >
              <Quote size={32} color="#4E87FF" className="quote-icon" />
              <div className="review-rating">
                {[...Array(review.rating)].map((_, i) => (
                  <Star key={i} size={20} fill="#FBBF24" color="#FBBF24" />
                ))}
              </div>
              <p className="review-text">"{review.text}"</p>
              <div className="review-author">
                <div className="author-avatar">
                  {review.name.charAt(0)}
                </div>
                <div className="author-info">
                  <div className="author-name">{review.name}</div>
                  <div className="author-subject">{review.subject} Student</div>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  )
}

export default ReviewsSection
