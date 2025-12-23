import { Link } from 'react-router-dom';
import styles from './BlogCard.module.css';

const BlogCard = ({ blog }) => {
  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  return (
    <article className={styles.card}>
      <div className={styles.content}>
        <div className={styles.header}>
          <h2 className={styles.title}>{blog.title}</h2>
          <time className={styles.date} dateTime={blog.publishDate}>
            {formatDate(blog.publishDate)}
          </time>
        </div>
        <p className={styles.description}>{blog.description}</p>
        <p className={styles.excerpt}>{blog.excerpt}</p>
        <Link to={`/blog/${blog.id}`} className={styles.readMore}>
          Read full post →
        </Link>
      </div>
    </article>
  );
};

export default BlogCard;

