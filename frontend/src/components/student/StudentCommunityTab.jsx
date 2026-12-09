import React, { useCallback, useEffect, useState } from 'react';
import {
  MessageSquare, Plus, ThumbsUp, Pin, Send, Search, Trash2, ShieldCheck, User
} from 'lucide-react';
import { apiRequest } from '../../api/client';
import { useAuth } from '../../context/AuthContext';

const TAG_STYLES = {
  Announcement: 'bg-blue-600 text-white',
  Doubt: 'bg-amber-50 text-amber-800 border border-amber-200',
  Project: 'bg-emerald-50 text-emerald-800 border border-emerald-200',
  Discussion: 'bg-sky-50 text-blue-800 border border-sky-200',
};

export default function StudentCommunityTab({ programs = [], onToast }) {
  const { user } = useAuth();
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterCourse, setFilterCourse] = useState('');
  const [filterTag, setFilterTag] = useState('');
  const [searchQ, setSearchQ] = useState('');
  const [showComposer, setShowComposer] = useState(false);

  const [newPost, setNewPost] = useState({
    title: '',
    courseId: 'general',
    tag: 'Discussion',
    content: '',
  });
  const [posting, setPosting] = useState(false);

  const [openThreadId, setOpenThreadId] = useState(null);
  const [replyDrafts, setReplyDrafts] = useState({});

  const loadPosts = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      if (filterCourse) qs.set('courseId', filterCourse);
      if (filterTag) qs.set('tag', filterTag);
      if (searchQ.trim()) qs.set('q', searchQ.trim());
      const res = await apiRequest(`/api/community/posts?${qs.toString()}`);
      setPosts(res?.posts || []);
    } catch (err) {
      onToast?.(err.message || 'Failed to load community discussions');
    } finally {
      setLoading(false);
    }
  }, [filterCourse, filterTag, searchQ, onToast]);

  useEffect(() => {
    loadPosts();
  }, [loadPosts]);

  const handleCreatePost = async (e) => {
    e.preventDefault();
    if (!newPost.title.trim() || !newPost.content.trim()) {
      onToast?.('Please enter both title and message.');
      return;
    }
    setPosting(true);
    try {
      await apiRequest('/api/community/posts', {
        method: 'POST',
        body: JSON.stringify(newPost),
      });
      onToast?.('Discussion posted to the community!');
      setNewPost({ title: '', courseId: 'general', tag: 'Discussion', content: '' });
      setShowComposer(false);
      await loadPosts();
    } catch (err) {
      onToast?.(err.message || 'Failed to create post');
    } finally {
      setPosting(false);
    }
  };

  const handleToggleLike = async (postId) => {
    try {
      const res = await apiRequest(`/api/community/posts/${postId}/like`, { method: 'POST' });
      setPosts((prev) =>
        prev.map((p) =>
          p.id === postId
            ? {
                ...p,
                likedByMe: res.liked,
                likes_count: Math.max(0, (p.likes_count || 0) + (res.liked ? 1 : -1)),
              }
            : p
        )
      );
    } catch (err) {
      onToast?.(err.message || 'Could not update like');
    }
  };

  const handleReplySubmit = async (e, postId) => {
    e.preventDefault();
    const content = (replyDrafts[postId] || '').trim();
    if (!content) return;
    try {
      await apiRequest(`/api/community/posts/${postId}/replies`, {
        method: 'POST',
        body: JSON.stringify({ content }),
      });
      setReplyDrafts((prev) => ({ ...prev, [postId]: '' }));
      await loadPosts();
      setOpenThreadId(postId);
    } catch (err) {
      onToast?.(err.message || 'Failed to submit reply');
    }
  };

  const handleDeletePost = async (postId) => {
    if (!window.confirm('Delete this discussion post?')) return;
    try {
      await apiRequest(`/api/community/posts/${postId}`, { method: 'DELETE' });
      onToast?.('Post deleted.');
      await loadPosts();
    } catch (err) {
      onToast?.(err.message || 'Failed to delete post');
    }
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="bg-white rounded-2xl border border-sky-200 p-5 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-extrabold text-slate-900 flex items-center gap-2">
            <MessageSquare className="w-5 h-5 text-blue-600" />
            Brainovision Student Community
          </h2>
          <p className="text-sm text-slate-600 mt-0.5">
            Ask doubts, share project progress, collaborate with batchmates, and get mentor feedback.
          </p>
        </div>
        <button
          onClick={() => setShowComposer((v) => !v)}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-sky-500 to-blue-600 hover:from-sky-600 hover:to-blue-700 text-white text-xs font-extrabold shadow-sm"
        >
          <Plus className="w-4 h-4" />
          {showComposer ? 'Close Composer' : 'Ask Doubt / Start Discussion'}
        </button>
      </div>

      {/* New Post Composer */}
      {showComposer && (
        <form onSubmit={handleCreatePost} className="bg-white rounded-2xl border border-sky-300 p-5 shadow-sm space-y-4">
          <h3 className="font-extrabold text-slate-900">Create New Discussion</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="md:col-span-1">
              <label className="block text-xs font-bold text-slate-600 mb-1">Topic / Course</label>
              <select
                value={newPost.courseId}
                onChange={(e) => setNewPost((p) => ({ ...p, courseId: e.target.value }))}
                className="w-full px-3 py-2 rounded-xl border border-sky-200 text-sm bg-white"
              >
                <option value="general">General Community</option>
                {programs.map((prog) => (
                  <option key={prog.id} value={prog.id}>{prog.shortName || prog.title}</option>
                ))}
              </select>
            </div>
            <div className="md:col-span-1">
              <label className="block text-xs font-bold text-slate-600 mb-1">Category Tag</label>
              <select
                value={newPost.tag}
                onChange={(e) => setNewPost((p) => ({ ...p, tag: e.target.value }))}
                className="w-full px-3 py-2 rounded-xl border border-sky-200 text-sm bg-white"
              >
                <option value="Discussion">Discussion</option>
                <option value="Doubt">Doubt / Help</option>
                <option value="Project">Project Showcase</option>
              </select>
            </div>
            <div className="md:col-span-1">
              <label className="block text-xs font-bold text-slate-600 mb-1">Title *</label>
              <input
                type="text"
                required
                placeholder="e.g., Doubt in RAG chunking size..."
                value={newPost.title}
                onChange={(e) => setNewPost((p) => ({ ...p, title: e.target.value }))}
                className="w-full px-3 py-2 rounded-xl border border-sky-200 text-sm"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">Details / Question *</label>
            <textarea
              rows={4}
              required
              placeholder="Describe your question, bug, or project showcase clearly..."
              value={newPost.content}
              onChange={(e) => setNewPost((p) => ({ ...p, content: e.target.value }))}
              className="w-full px-3 py-2 rounded-xl border border-sky-200 text-sm"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowComposer(false)}
              className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-600"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={posting}
              className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-extrabold disabled:opacity-50"
            >
              <Send className="w-3.5 h-3.5" />
              {posting ? 'Posting...' : 'Publish Post'}
            </button>
          </div>
        </form>
      )}

      {/* Filter Bar */}
      <div className="bg-white rounded-2xl border border-sky-200 p-4 flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-4 h-4 text-sky-600 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQ}
            onChange={(e) => setSearchQ(e.target.value)}
            placeholder="Search discussions, tags, authors..."
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-sky-200 text-sm bg-sky-50/40 focus:bg-white focus:outline-none"
          />
        </div>
        <select
          value={filterCourse}
          onChange={(e) => setFilterCourse(e.target.value)}
          className="px-3 py-2 rounded-xl border border-sky-200 text-sm bg-white"
        >
          <option value="">All Topics</option>
          <option value="general">General Community</option>
          {programs.map((prog) => (
            <option key={prog.id} value={prog.id}>{prog.shortName || prog.title}</option>
          ))}
        </select>
        <select
          value={filterTag}
          onChange={(e) => setFilterTag(e.target.value)}
          className="px-3 py-2 rounded-xl border border-sky-200 text-sm bg-white"
        >
          <option value="">All Tags</option>
          <option value="Announcement">Announcement</option>
          <option value="Doubt">Doubt</option>
          <option value="Project">Project</option>
          <option value="Discussion">Discussion</option>
        </select>
      </div>

      {/* Posts Feed */}
      <div className="space-y-4">
        {loading ? (
          <div className="bg-white rounded-2xl border border-sky-200 p-8 text-center text-sm font-bold text-blue-700">
            Loading community feed...
          </div>
        ) : posts.length === 0 ? (
          <div className="bg-white rounded-2xl border border-sky-200 p-10 text-center text-sm text-slate-500">
            No discussions found yet. Start the conversation above!
          </div>
        ) : (
          posts.map((post) => {
            const isOpen = openThreadId === post.id;
            const replies = post.replies || [];
            const canDelete = user?.role === 'admin' || user?.id === post.user_id;
            return (
              <div
                key={post.id}
                className={`bg-white rounded-2xl border p-5 shadow-sm space-y-3 ${
                  post.is_pinned ? 'border-blue-300 ring-1 ring-sky-200' : 'border-sky-200'
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      {Boolean(post.is_pinned) && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-sky-100 text-blue-800 text-[11px] font-extrabold">
                          <Pin className="w-3 h-3" /> Pinned
                        </span>
                      )}
                      <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${TAG_STYLES[post.tag] || TAG_STYLES.Discussion}`}>
                        {post.tag}
                      </span>
                      <span className="px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 text-[11px] font-semibold">
                        {post.course_name || (post.course_id === 'general' ? 'General' : post.course_id)}
                      </span>
                    </div>
                    <h3 className="text-base font-extrabold text-slate-900">{post.title}</h3>
                  </div>
                  {canDelete && (
                    <button
                      onClick={() => handleDeletePost(post.id)}
                      className="p-1.5 rounded-lg border border-rose-200 text-rose-600 hover:bg-rose-50"
                      title="Delete Post"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                <p className="text-sm text-slate-700 whitespace-pre-wrap leading-relaxed">{post.content}</p>

                <div className="pt-2 border-t border-sky-100 flex flex-wrap items-center justify-between gap-3 text-xs">
                  <div className="flex items-center gap-2 text-slate-500">
                    {post.author_role === 'admin' ? (
                      <ShieldCheck className="w-4 h-4 text-blue-600" />
                    ) : (
                      <User className="w-4 h-4 text-sky-600" />
                    )}
                    <span className="font-bold text-slate-800">{post.author_name}</span>
                    {post.author_role === 'admin' && (
                      <span className="px-1.5 py-0.5 rounded bg-blue-100 text-blue-800 text-[10px] font-extrabold uppercase">
                        Mentor
                      </span>
                    )}
                    <span>&bull; {String(post.created_at || '').slice(0, 10)}</span>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handleToggleLike(post.id)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-bold transition ${
                        post.likedByMe
                          ? 'bg-blue-600 text-white border-blue-600'
                          : 'border-sky-200 text-slate-700 hover:bg-sky-50'
                      }`}
                    >
                      <ThumbsUp className="w-3.5 h-3.5" />
                      {post.likes_count || 0}
                    </button>
                    <button
                      onClick={() => setOpenThreadId(isOpen ? null : post.id)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-sky-200 text-blue-700 hover:bg-sky-50 text-xs font-bold"
                    >
                      <MessageSquare className="w-3.5 h-3.5" />
                      {replies.length} {replies.length === 1 ? 'Reply' : 'Replies'}
                    </button>
                  </div>
                </div>

                {isOpen && (
                  <div className="pt-3 border-t border-sky-100 space-y-3">
                    {replies.length > 0 && (
                      <div className="space-y-2 pl-3 border-l-2 border-sky-200">
                        {replies.map((r) => (
                          <div key={r.id} className="bg-sky-50/60 rounded-xl p-3 text-sm space-y-1">
                            <div className="flex items-center gap-2 text-xs">
                              <span className="font-extrabold text-slate-900">{r.author_name}</span>
                              {r.author_role === 'admin' && (
                                <span className="px-1.5 py-0.5 rounded bg-blue-600 text-white text-[10px] font-bold">Mentor</span>
                              )}
                              <span className="text-slate-400">{String(r.created_at || '').slice(0, 16).replace('T', ' ')}</span>
                            </div>
                            <p className="text-slate-700 whitespace-pre-wrap text-xs sm:text-sm">{r.content}</p>
                          </div>
                        ))}
                      </div>
                    )}

                    <form onSubmit={(e) => handleReplySubmit(e, post.id)} className="flex items-center gap-2">
                      <input
                        type="text"
                        placeholder="Write a helpful reply..."
                        value={replyDrafts[post.id] || ''}
                        onChange={(e) => setReplyDrafts((prev) => ({ ...prev, [post.id]: e.target.value }))}
                        className="flex-1 px-3 py-2 rounded-xl border border-sky-200 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
                      />
                      <button
                        type="submit"
                        className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold flex items-center gap-1"
                      >
                        <Send className="w-3.5 h-3.5" /> Reply
                      </button>
                    </form>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
