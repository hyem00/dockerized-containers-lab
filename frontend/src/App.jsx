// frontend/src/App.jsx
import { useState, useEffect } from "react";

function App() {
  const [posts, setPosts] = useState([]);
  const [newPost, setNewPost] = useState({ title: "", content: "" });
  const [editingPost, setEditingPost] = useState(null); // 수정 중인 게시글 상태

  const API_URL = "http://192.168.100.48:8080/posts";

  // 게시글 목록 불러오기
  const fetchPosts = async () => {
    try {
      const response = await fetch(API_URL);
      const data = await response.json();
      setPosts(data);
    } catch (error) {
      console.error("Failed to fetch posts:", error);
    }
  };

  useEffect(() => {
    fetchPosts();
  }, []);

  // 새 게시글 작성
  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await fetch(API_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newPost),
      });
      setNewPost({ title: "", content: "" });
      fetchPosts();
    } catch (error) {
      console.error("Failed to create post:", error);
    }
  };

  // 게시글 삭제
  const handleDelete = async (id) => {
    if (!window.confirm("정말 삭제하시겠습니까?")) return;
    try {
      await fetch(`${API_URL}/${id}`, { method: "DELETE" });
      fetchPosts();
    } catch (error) {
      console.error("Failed to delete post:", error);
    }
  };

  // 수정 모드로 변경
  const startEdit = (post) => {
    setEditingPost({ ...post });
  };

  // 수정 입력값 변경
  const handleEditChange = (e) => {
    const { name, value } = e.target;
    setEditingPost((prev) => ({ ...prev, [name]: value }));
  };

  // 수정 저장
  const handleUpdate = async () => {
    try {
      await fetch(`${API_URL}/${editingPost.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editingPost),
      });
      setEditingPost(null);
      fetchPosts();
    } catch (error) {
      console.error("Failed to update post:", error);
    }
  };

  return (
    <div style={{ padding: "20px" }}>
      <h1>닉시 게시판</h1>
      <form
        onSubmit={handleSubmit}
        style={{
          display: "flex",
          flexDirection: "column",
          gap: "10px",
          maxWidth: "400px",
          margin: "0 auto",
          padding: "20px",
          border: "1px solid #ccc",
          borderRadius: "8px",
        }}
      >
        <input
          type="text"
          placeholder="제목"
          value={newPost.title}
          onChange={(e) => setNewPost({ ...newPost, title: e.target.value })}
        />
        <textarea
          placeholder="내용"
          value={newPost.content}
          onChange={(e) => setNewPost({ ...newPost, content: e.target.value })}
        />
        <button type="submit">작성</button>
      </form>

      <hr />
      <h2>게시글 목록</h2>

      {posts.map((post) => (
        <div
          key={post.id}
          style={{
            border: "1px solid #ccc",
            padding: "10px",
            margin: "10px 0",
          }}
        >
          {editingPost?.id === post.id ? (
            // 수정 모드
            <div>
              <input
                type="text"
                name="title"
                value={editingPost.title}
                onChange={handleEditChange}
                style={{ display: "block", marginBottom: "8px", width: "100%" }}
              />
              <textarea
                name="content"
                value={editingPost.content}
                onChange={handleEditChange}
                style={{ display: "block", marginBottom: "8px", width: "100%" }}
              />
              <button onClick={handleUpdate}>저장</button>
              <button onClick={() => setEditingPost(null)}>취소</button>
            </div>
          ) : (
            // 일반 모드
            <>
              <h3>{post.title}</h3>
              <p>{post.content}</p>
              <button onClick={() => startEdit(post)}>수정</button>
              <button onClick={() => handleDelete(post.id)}>삭제</button>
            </>
          )}
        </div>
      ))}
    </div>
  );
}

export default App;
