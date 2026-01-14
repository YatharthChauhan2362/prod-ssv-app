import React from 'react'
import { motion } from 'framer-motion'
import { useInView } from 'framer-motion'
import { useRef } from 'react'
import { BookOpen, Play, Clock } from 'lucide-react'

const CoursesSection = () => {
  const ref = useRef(null)
  const isInView = useInView(ref, { once: true, margin: '-100px' })

  const subjects = [
    {
      name: 'Physics',
      color: '#EF4444',
      bgColor: '#FEE2E2',
      description: 'Master concepts from mechanics to modern physics',
      courses: '200+',
    },
    {
      name: 'Chemistry',
      color: '#10B981',
      bgColor: '#DCFCE7',
      description: 'Learn organic, inorganic, and physical chemistry',
      courses: '180+',
    },
    {
      name: 'Mathematics',
      color: '#4F46E5',
      bgColor: '#E0E7FF',
      description: 'From algebra to calculus and beyond',
      courses: '220+',
    },
  ]

  return (
    <section id="courses" className="courses-section" ref={ref}>
      <div className="container">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={isInView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.6 }}
          className="section-header"
        >
          <h2 className="section-title">Comprehensive Course Library</h2>
          <p className="section-description">
            Access hundreds of high-quality video courses across all subjects
          </p>
        </motion.div>

        <div className="courses-grid">
          {subjects.map((subject, index) => (
            <motion.div
              key={subject.name}
              initial={{ opacity: 0, scale: 0.8 }}
              animate={isInView ? {
                opacity: 1,
                scale: 1,
                borderColor: [
                  `${subject.color}40`,
                  `${subject.color}80`,
                  `${subject.color}40`,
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
                y: -15,
                scale: 1.05,
                borderColor: subject.color,
                boxShadow: `0 0 30px ${subject.color}40`,
              }}
              className="course-card"
              style={{
                borderWidth: '2px',
                borderStyle: 'solid',
                borderColor: `${subject.color}40`,
              }}
            >
              <motion.div
                className="course-icon-wrapper"
                style={{
                  backgroundColor: subject.bgColor,
                  color: subject.color,
                }}
                whileHover={{ rotate: 360 }}
                transition={{ duration: 0.6 }}
              >
                <BookOpen size={48} />
              </motion.div>
              <h3 className="course-title">{subject.name}</h3>
              <p className="course-description">{subject.description}</p>
              <motion.div
                className="course-highlight"
                style={{ backgroundColor: subject.color }}
                initial={{ width: 0 }}
                animate={isInView ? { width: '100%' } : {}}
                transition={{ duration: 0.8, delay: 0.5 + index * 0.2 }}
              />
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  )
}

export default CoursesSection
