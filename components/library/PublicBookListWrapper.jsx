import React, { useEffect, useState } from 'react';
import BookList from './bookList';
import bookService from './bookService';

const PublicBookListWrapper = () => {
  const [books, setBooks] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchPublicBooks = async () => {
      try {
        const response = await bookService.getPublicBooks();
        setBooks(response.documents || []);
      } catch (error) {
        console.error('Failed to fetch public books:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchPublicBooks();
  }, []);

  if (loading) {
    return <div className="text-center py-10">Loading books...</div>;
  }

  if (books.length === 0) {
    return (
      <div className="text-center py-20">
        <h2 className="text-2xl font-bold text-gray-700 mb-4">No public books available</h2>
        <p className="text-gray-600">Check if books have "isPublic: true" in database</p>
      </div>
    );
  }

  return <BookList books={books} />;
};

export default PublicBookListWrapper;