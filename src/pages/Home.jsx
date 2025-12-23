import { blogPosts } from '../data/blogData';
import BlogCard from '../components/BlogCard';
import styles from './Home.module.css';

const Home = () => {
  return (
    <div className={styles.container}>
      <div className={styles.content}>
        <header className={styles.header}>
          <h1 className={styles.title}>Research & Insights</h1>
          <p className={styles.subtitle}>
            Expert analysis and market perspectives from our investment team
          </p>
        </header>
        <div className={styles.blogGrid}>
          {blogPosts.map((blog) => (
            <BlogCard key={blog.id} blog={blog} />
          ))}
        </div>
      </div>
    </div>
  );
};

export default Home;

