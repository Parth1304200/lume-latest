import React, { useState } from 'react';
import Sidebar from '../components/layout/Sidebar';
import Topbar from '../components/layout/Topbar';
import { User, Heart, MessageCircle, Share2, MoreHorizontal } from 'lucide-react';
import '../components/layout/Layout.css';
import './Community.css';

const Community = () => {
    const [posts] = useState([
        {
            id: 1,
            author: 'Sarah Chen',
            handle: '@sarah_learns',
            time: '1h ago',
            content: 'Just solved a really challenging calculus problem! Math is beautiful \u25B3', // Triangle symbol approximation
            likes: 34,
            comments: 'Reply',
            isLiked: false
        },
        {
            id: 2,
            author: 'Mike Johnson',
            handle: '@mike_codes',
            time: '3h ago',
            content: 'Finished my first React project! The component structure finally makes sense \uD83C\uDF89', // Party popper
            likes: 52,
            comments: 'Reply',
            isLiked: false
        }
    ]);

    const [suggestions] = useState([
        { id: 1, name: 'Sarah Chen', handle: '@sarah_learns', isFollowing: false },
        { id: 2, name: 'Mike Johnson', handle: '@mike_codes', isFollowing: true }
    ]);

    return (
        <div className="dashboard-layout">
            <Sidebar />
            <main className="main-content">
                <Topbar />

                <div className="community-container">
                    <div className="community-header">
                        <h1 className="community-title">Community Feed</h1>
                        <p className="community-subtitle">See what other students are learning</p>
                    </div>

                    <div className="community-content">
                        {/* Left Column: Feed */}
                        <div className="feed-section">
                            {posts.map(post => (
                                <div key={post.id} className="feed-post">
                                    <div className="post-header">
                                        <div className="user-avatar">
                                            <User size={20} />
                                        </div>
                                        <div className="post-info">
                                            <div>
                                                <span className="post-author">{post.author}</span>
                                                <span className="post-meta"> {post.handle} · {post.time}</span>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="post-body" style={{ marginBottom: '16px', lineHeight: '1.5', fontSize: '15px' }}>
                                        {post.content}
                                    </div>

                                    <div className="post-actions">
                                        <button className="action-item">
                                            <Heart size={18} />
                                            <span>{post.likes}</span>
                                        </button>
                                        <button className="action-item">
                                            <MessageCircle size={18} />
                                            <span>{post.comments}</span>
                                        </button>
                                        <button className="action-item">
                                            <Share2 size={18} />
                                            <span>Share</span>
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>

                        {/* Right Column: Suggested Students */}
                        <div className="suggested-section">
                            <h3 className="section-title">Suggested Students</h3>
                            <div className="suggestion-list">
                                {suggestions.map(user => (
                                    <div key={user.id} className="suggestion-item">
                                        <div className="suggestion-user">
                                            <div className="user-avatar">
                                                <User size={18} />
                                            </div>
                                            <div>
                                                <div style={{ fontSize: '14px', fontWeight: '500' }}>{user.name}</div>
                                                <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>{user.handle}</div>
                                            </div>
                                        </div>
                                        <button className={`follow-btn ${user.isFollowing ? 'following' : 'follow'}`}>
                                            {user.isFollowing ? 'Following' : 'Follow'}
                                        </button>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                </div>
            </main>
        </div>
    );
};

export default Community;
