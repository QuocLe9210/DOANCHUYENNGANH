"use client";

import { useEffect, useState, useRef } from "react";
import { useParams, useRouter } from "next/navigation";
import { BookOpen, ArrowLeft, Loader2, ChevronLeft, ChevronRight, AlertCircle } from "lucide-react";
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import axios from 'axios';

export default function NotesPage() {
  const params = useParams();
  const router = useRouter();
  const [chapters, setChapters] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  
  // Ref để scroll to top
  const contentRef = useRef(null);

  useEffect(() => {
    fetchCourseData();
  }, [params.courseId]);

  // Auto scroll to top khi chuyển chương
  useEffect(() => {
    if (contentRef.current) {
      contentRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    // Scroll window to top
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [currentIndex]);

  const fetchCourseData = async () => {
    try {
      setLoading(true);
      setError(null);
      
      console.log("📚 Fetching course data for:", params.courseId);
      
      const response = await axios.post(`/api/study-type`, {
        courseId: params.courseId,
        studyType: "ALL"
      });
      
      console.log("📦 Full API Response:", response.data);
      
      if (!response.data.course) {
        throw new Error("No course data received");
      }

      const course = response.data.course;
      let courseLayout = course.courseLayout || course.course_layout;
      
      if (typeof courseLayout === 'string') {
        courseLayout = JSON.parse(courseLayout);
      }

      let chaptersData = [];
      if (courseLayout?.chapters && Array.isArray(courseLayout.chapters)) {
        chaptersData = courseLayout.chapters;
      } else if (Array.isArray(courseLayout)) {
        chaptersData = courseLayout;
      }

      const formattedChapters = chaptersData.map((chapter, index) => {
        let content = `# ${chapter.chapterName || `Chương ${index + 1}`}\n\n`;
        
        if (chapter.objective) {
          content += `## 🎯 Mục tiêu\n\n${chapter.objective}\n\n`;
        }

        if (chapter.lessons && Array.isArray(chapter.lessons)) {
          chapter.lessons.forEach((lesson, lIndex) => {
            content += `## ${lIndex + 1}. ${lesson.lessonName || `Bài ${lIndex + 1}`}\n\n`;
            
            if (lesson.content) {
              content += `${lesson.content}\n\n`;
            }

            if (lesson.examples && Array.isArray(lesson.examples) && lesson.examples.length > 0) {
              content += `### 📝 Ví dụ:\n\n`;
              lesson.examples.forEach((ex, eIndex) => {
                if (ex.english) {
                  content += `**${eIndex + 1}. ${ex.english}**\n\n`;
                  if (ex.vietnamese) {
                    content += `*Tiếng Việt:* ${ex.vietnamese}\n\n`;
                  }
                  if (ex.explanation) {
                    content += `💡 *${ex.explanation}*\n\n`;
                  }
                }
              });
            }

            if (lesson.quiz && Array.isArray(lesson.quiz) && lesson.quiz.length > 0) {
              content += `### ❓ Bài tập:\n\n`;
              lesson.quiz.forEach((q, qIndex) => {
                content += `**Câu ${qIndex + 1}:** ${q.question}\n\n`;
                if (q.options && Array.isArray(q.options)) {
                  q.options.forEach(opt => {
                    content += `- ${opt}\n`;
                  });
                  content += `\n`;
                }
                if (q.correctAnswer) {
                  content += `✅ **Đáp án:** ${q.correctAnswer}\n\n`;
                }
                if (q.explanation) {
                  content += `💡 *${q.explanation}*\n\n`;
                }
              });
            }
          });
        }

        return {
          id: index,
          chapterNumber: chapter.chapterNumber || index + 1,
          chapterName: chapter.chapterName || `Chương ${index + 1}`,
          content: content
        };
      });

      setChapters(formattedChapters);
      console.log(`✅ Loaded ${formattedChapters.length} chapters successfully`);

    } catch (err) {
      console.error("❌ Error loading course:", err);
      setError(err.response?.data?.message || err.message || "Lỗi tải dữ liệu");
    } finally {
      setLoading(false);
    }
  };

  const handleChapterChange = (newIndex) => {
    setCurrentIndex(newIndex);
  };

  const handleNext = () => {
    if (currentIndex < chapters.length - 1) {
      handleChapterChange(currentIndex + 1);
    }
  };

  const handlePrevious = () => {
    if (currentIndex > 0) {
      handleChapterChange(currentIndex - 1);
    }
  };

  const currentChapter = chapters[currentIndex];

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-purple-50 to-blue-50">
        <div className="text-center">
          <Loader2 className="w-12 h-12 animate-spin text-purple-600 mx-auto mb-4" />
          <p className="text-gray-600 font-medium">Đang tải ghi chú...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-50 to-blue-50 p-6">
        <button onClick={() => router.back()} className="flex items-center gap-2 text-purple-600 hover:text-purple-700 mb-6">
          <ArrowLeft className="w-5 h-5" />
          Quay về
        </button>
        <div className="max-w-4xl mx-auto">
          <div className="bg-red-50 border-l-4 border-red-500 rounded-2xl shadow-lg p-8">
            <div className="flex items-start gap-4">
              <AlertCircle className="w-8 h-8 text-red-500 flex-shrink-0 mt-1" />
              <div className="flex-1">
                <h2 className="text-2xl font-bold text-red-800 mb-2">❌ Lỗi tải dữ liệu</h2>
                <p className="text-red-700 mb-4">{error}</p>
                <button
                  onClick={() => window.location.reload()}
                  className="px-6 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 font-medium"
                >
                  🔄 Thử lại
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (chapters.length === 0) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-50 to-blue-50 p-6">
        <button onClick={() => router.back()} className="flex items-center gap-2 text-purple-600 hover:text-purple-700 mb-6">
          <ArrowLeft className="w-5 h-5" />
          Quay về
        </button>
        <div className="max-w-4xl mx-auto bg-white rounded-2xl shadow-lg p-8 text-center">
          <BookOpen className="w-16 h-16 mx-auto text-purple-400 mb-4" />
          <h2 className="text-2xl font-bold text-gray-800 mb-2">Không có nội dung</h2>
          <p className="text-gray-600">Khóa học chưa có chapters</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 to-blue-50 p-4 md:p-6">
      {/* Scroll anchor */}
      <div ref={contentRef} className="absolute top-0" />
      
      <button onClick={() => router.back()} className="flex items-center gap-2 text-purple-600 hover:text-purple-700 mb-6">
        <ArrowLeft className="w-5 h-5" />
        Quay về
      </button>

      <div className="max-w-5xl mx-auto">
        {/* Header */}
        <div className="bg-white rounded-2xl shadow-lg p-6 mb-6 text-center">
          <h1 className="text-3xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-purple-600 to-blue-600 mb-2">
            📚 Ghi Chú Học Tập
          </h1>
          <p className="text-gray-600">Nắm vững kiến thức từng chương</p>
          <p className="text-sm text-gray-400 mt-2">Tổng: {chapters.length} chương</p>
        </div>

        {/* Progress */}
        <div className="bg-white rounded-2xl shadow-lg p-6 mb-6">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-full bg-gradient-to-r from-purple-500 to-pink-500 flex items-center justify-center text-white font-bold">
                {currentIndex + 1}
              </div>
              <div>
                <p className="text-sm text-gray-500">Tiến độ</p>
                <p className="font-semibold text-gray-800">
                  Chương {currentIndex + 1} / {chapters.length}
                </p>
              </div>
            </div>
            <div className="text-right">
              <p className="text-sm text-gray-500">Hoàn thành</p>
              <p className="text-2xl font-bold text-purple-600">
                {Math.round(((currentIndex + 1) / chapters.length) * 100)}%
              </p>
            </div>
          </div>

          <div className="w-full bg-gray-200 rounded-full h-3 mb-4">
            <div
              className="bg-gradient-to-r from-purple-500 to-pink-500 h-3 rounded-full transition-all"
              style={{ width: `${((currentIndex + 1) / chapters.length) * 100}%` }}
            />
          </div>

          <div className="flex flex-wrap gap-2 justify-center">
            {chapters.map((chapter, index) => (
              <button
                key={chapter.id}
                onClick={() => handleChapterChange(index)}
                className={`px-4 py-2 rounded-lg font-medium transition-all ${
                  index === currentIndex
                    ? "bg-purple-600 text-white shadow-lg"
                    : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                }`}
              >
                {index + 1}
              </button>
            ))}
          </div>
        </div>

        {/* Content */}
        {currentChapter && (
          <div className="bg-white rounded-2xl shadow-xl p-8 mb-6">
            <div className="flex items-center gap-2 bg-purple-100 rounded-lg px-4 py-2 w-fit mb-6">
              <BookOpen className="w-5 h-5 text-purple-600" />
              <span className="text-sm font-medium text-purple-600">
                {currentChapter.chapterName}
              </span>
            </div>

            <div className="prose prose-lg max-w-none">
              <ReactMarkdown 
                remarkPlugins={[remarkGfm]}
                components={{
                  h1: ({node, ...props}) => <h1 className="text-3xl font-bold text-gray-900 mb-4 mt-8 border-b-2 border-purple-200 pb-2" {...props} />,
                  h2: ({node, ...props}) => <h2 className="text-2xl font-bold text-gray-800 mb-3 mt-6" {...props} />,
                  h3: ({node, ...props}) => <h3 className="text-xl font-semibold text-gray-700 mb-2 mt-4" {...props} />,
                  p: ({node, ...props}) => <p className="text-gray-700 leading-relaxed mb-4" {...props} />,
                  ul: ({node, ...props}) => <ul className="list-disc list-outside ml-6 space-y-2 mb-4" {...props} />,
                  ol: ({node, ...props}) => <ol className="list-decimal list-outside ml-6 space-y-2 mb-4" {...props} />,
                  li: ({node, ...props}) => <li className="ml-2 text-gray-700" {...props} />,
                  strong: ({node, ...props}) => <strong className="font-bold text-gray-900" {...props} />,
                  em: ({node, ...props}) => <em className="italic text-purple-600" {...props} />,
                  code: ({node, inline, ...props}) => 
                    inline 
                      ? <code className="bg-purple-100 text-purple-700 px-2 py-0.5 rounded text-sm" {...props} />
                      : <code className="block bg-gray-900 text-gray-100 p-4 rounded-lg text-sm overflow-x-auto" {...props} />
                }}
              >
                {currentChapter.content}
              </ReactMarkdown>
            </div>

            {/* Quick navigation at bottom of content */}
            <div className="mt-8 pt-6 border-t-2 border-gray-100 flex gap-4">
              <button
                onClick={handlePrevious}
                disabled={currentIndex === 0}
                className="flex-1 flex items-center justify-center gap-2 px-6 py-3 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 disabled:opacity-50 disabled:cursor-not-allowed font-medium transition-all"
              >
                <ChevronLeft className="w-5 h-5" />
                Chương trước
              </button>
              
              <button
                onClick={handleNext}
                disabled={currentIndex === chapters.length - 1}
                className="flex-1 flex items-center justify-center gap-2 px-6 py-3 bg-purple-600 text-white rounded-lg hover:bg-purple-700 disabled:opacity-50 disabled:cursor-not-allowed font-medium transition-all"
              >
                Chương tiếp theo
                <ChevronRight className="w-5 h-5" />
              </button>
            </div>
          </div>
        )}

        {/* Bottom Navigation */}
        <div className="flex gap-4 mb-4">
          <button
            onClick={handlePrevious}
            disabled={currentIndex === 0}
            className="flex-1 flex items-center justify-center gap-2 px-6 py-4 bg-white border-2 border-purple-200 text-purple-600 rounded-xl hover:bg-purple-50 disabled:opacity-50 disabled:cursor-not-allowed font-medium"
          >
            <ChevronLeft className="w-5 h-5" />
            Trước
          </button>
          
          <button
            onClick={handleNext}
            disabled={currentIndex === chapters.length - 1}
            className="flex-1 flex items-center justify-center gap-2 px-6 py-4 bg-white border-2 border-purple-200 text-purple-600 rounded-xl hover:bg-purple-50 disabled:opacity-50 disabled:cursor-not-allowed font-medium"
          >
            Sau
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>

        <button
          onClick={() => router.push("/dashboard")}
          className="w-full px-6 py-4 bg-gradient-to-r from-purple-600 to-blue-600 text-white rounded-xl hover:shadow-lg transition-all font-medium"
        >
          ← Dashboard
        </button>
      </div>
    </div>
  );
}