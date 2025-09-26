// backend/main.go
package main

import (
	"database/sql"
	"fmt"
	"net/http"
	"os"

	"github.com/gin-contrib/cors"
	"github.com/gin-gonic/gin"
	_ "github.com/lib/pq"
)

// Post 구조체 정의
type Post struct {
    ID      int    `json:"id"`
    Title   string `json:"title" binding:"required"`
    Content string `json:"content" binding:"required"`
}

var db *sql.DB

func main() {
    // 1. 데이터베이스 연결 설정
    dbUser := os.Getenv("POSTGRES_USER")
    dbPassword := os.Getenv("POSTGRES_PASSWORD")
    dbName := os.Getenv("POSTGRES_DB")
    dbHost := os.Getenv("POSTGRES_HOST")
    dbPort := os.Getenv("POSTGRES_PORT")

    psqlInfo := fmt.Sprintf("host=%s port=%s user=%s password=%s dbname=%s sslmode=disable",
        dbHost, dbPort, dbUser, dbPassword, dbName)

    var err error
    db, err = sql.Open("postgres", psqlInfo)
    if err != nil {
        panic(err)
    }
    defer db.Close()

    err = db.Ping()
    if err != nil {
        panic(err)
    }
    fmt.Println("Successfully connected to the database!")

    

    // 2. Gin 라우터 설정
    r := gin.Default()

    r.Use(cors.New(cors.Config{
        AllowOrigins:     []string{
            "http://localhost:3000", // 기존 로컬호스트
            "http://192.168.100.48:3000", // 같은 네트워크 내 접속 
        },
        AllowMethods: []string{"GET", "POST", "PUT", "DELETE", "OPTIONS"},
        AllowHeaders: []string{"Origin", "Content-Type", "Authorization"},
        ExposeHeaders: []string{"Content-Length"},
        AllowCredentials: true,
        AllowOriginFunc: func(origin string) bool {
            return origin == "http://localhost:3000"
        },
        MaxAge: 12 * 3600,
    }))

    r.GET("/posts", getPosts)
    r.POST("/posts", createPost)
    r.GET("/posts/:id", getPostByID)
    r.PUT("/posts/:id", updatePost)
    r.DELETE("/posts/:id", deletePost)

    // 3. 서버 실행
    r.Run(":8080") // 8080 포트에서 실행
}

// 4. API 핸들러 함수들
func getPosts(c *gin.Context) {
    rows, err := db.Query("SELECT id, title, content FROM posts")
    if err != nil {
        c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to retrieve posts"})
        return
    }
    defer rows.Close()

    posts := []Post{}
    for rows.Next() {
        var p Post
        if err := rows.Scan(&p.ID, &p.Title, &p.Content); err != nil {
            c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to scan row"})
            return
        }
        posts = append(posts, p)
    }
    c.JSON(http.StatusOK, posts)
}

func createPost(c *gin.Context) {
    var newPost Post
    if err := c.ShouldBindJSON(&newPost); err != nil {
        c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
        return
    }

    sqlStatement := `INSERT INTO posts (title, content) VALUES ($1, $2) RETURNING id`
    id := 0
    err := db.QueryRow(sqlStatement, newPost.Title, newPost.Content).Scan(&id)
    if err != nil {
        c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to create post"})
        return
    }
    newPost.ID = id
    c.JSON(http.StatusCreated, newPost)
}

func getPostByID(c *gin.Context) {
    id := c.Param("id")
    var post Post
    err := db.QueryRow("SELECT id, title, content FROM posts WHERE id = $1", id).Scan(&post.ID, &post.Title, &post.Content)
    if err != nil {
        if err == sql.ErrNoRows {
            c.JSON(http.StatusNotFound, gin.H{"error": "Post not found"})
            return
        }
        c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to retrieve post"})
        return
    }
    c.JSON(http.StatusOK, post)
}

func updatePost(c *gin.Context) {
    id := c.Param("id")
    var updatedPost Post
    if err := c.ShouldBindJSON(&updatedPost); err != nil {
        c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
        return
    }

    result, err := db.Exec("UPDATE posts SET title = $1, content = $2 WHERE id = $3", updatedPost.Title, updatedPost.Content, id)
    if err != nil {
        c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to update post"})
        return
    }
    rowsAffected, _ := result.RowsAffected()
    if rowsAffected == 0 {
        c.JSON(http.StatusNotFound, gin.H{"error": "Post not found"})
        return
    }
    c.JSON(http.StatusOK, gin.H{"message": "Post updated successfully"})
}

func deletePost(c *gin.Context) {
    id := c.Param("id")
    result, err := db.Exec("DELETE FROM posts WHERE id = $1", id)
    if err != nil {
        c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to delete post"})
        return
    }
    rowsAffected, _ := result.RowsAffected()
    if rowsAffected == 0 {
        c.JSON(http.StatusNotFound, gin.H{"error": "Post not found"})
        return
    }
    c.JSON(http.StatusOK, gin.H{"message": "Post deleted successfully"})
}