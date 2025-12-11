"use client";

import { useEffect, useState, Suspense } from "react";
import { useUser } from "@clerk/nextjs";
import { useRouter } from "next/navigation";
import { BookOpen, Clock, Target, Loader2, AlertCircle } from "lucide-react";

// Main Dashboard Content Component
function DashboardContent() {
  const { user, isLoaded } = useUser();
  const router = useRouter();
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (isLoaded && user) {
      fetchCourses();
    }
  }, [isLoaded, user]);

  const fetchCourses = async () => {
    try {
      setLoading(true);
      setError(null);

      const userEmail = user?.primaryEmailAddress?.emailAddress;

      if (!userEmail) {
        throw new Error("Không tìm thấy email người dùng");
      }

      console.log("📚 Fetching courses for:", userEmail);

      // Call API POST method với createdBy
      const response = await fetch("/api/courses", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          createdBy: userEmail,
        }),
      });

      if (!response.ok) {
        throw new Error(`API error: ${response.status}`);
      }

      const data = await response.json();

      console.log("✅ API Response:", data);

      // API trả về { result: [...] }
      const coursesList = data.result || [];

      console.log("✅ Total courses:", coursesList.length);

      setCourses(coursesList);
    } catch (err) {
      console.error("❌ Error fetching courses:", err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleCourseClick = (courseId) => {
    console.log("🔗 Navigating to course ID:", courseId);
    router.push(`/course/${courseId}`);
  };

  // Loading state
  if (!isLoaded || loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <Loader2 className="w-12 h-12 animate-spin text-purple-600 mx-auto mb-4" />
          <p className="text-gray-600">Đang tải khóa học...</p>
        </div>
      </div>
    );
  }

  // Error state
  if (error) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center max-w-md mx-auto">
          <div className="bg-red-50 border border-red-200 rounded-lg p-6">
            <AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-4" />
            <h3 className="text-red-800 font-semibold mb-2">Có lỗi xảy ra</h3>
            <p className="text-red-600 mb-4 text-sm">{error}</p>
            <button
              onClick={fetchCourses}
              className="bg-red-600 text-white px-6 py-2 rounded-lg hover:bg-red-700 transition"
            >
              Thử lại
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Empty state
  if (courses.length === 0) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center max-w-md mx-auto">
          <BookOpen className="w-16 h-16 text-gray-400 mx-auto mb-4" />
          <h3 className="text-xl font-semibold text-gray-700 mb-2">
            Chưa có khóa học nào
          </h3>
          <p className="text-gray-500 mb-6">
            Bạn chưa tạo khóa học nào. Hãy tạo khóa học đầu tiên của bạn!
          </p>
          <button
            onClick={() => router.push("/create-course")}
            className="bg-purple-600 text-white px-6 py-3 rounded-lg hover:bg-purple-700 transition font-medium"
          >
            + Tạo khóa học mới
          </button>
        </div>
      </div>
    );
  }

  // Main content with courses
  return (
    <div className="p-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-800 mb-2">
          Khóa học của tôi
        </h1>
        <p className="text-gray-600">
          Bạn có{" "}
          <span className="font-semibold text-purple-600">
            {courses.length}
          </span>{" "}
          khóa học
        </p>
      </div>

      {/* Course Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {courses.map((course) => (
          <CourseCard
            key={course.id}
            course={course}
            onClick={() => handleCourseClick(course.id)}
          />
        ))}
      </div>
    </div>
  );
}

// Course Card Component
function CourseCard({ course, onClick }) {
  const getStatusColor = (status) => {
    switch (status) {
      case "Ready":
        return "bg-green-100 text-green-800 border-green-200";
      case "Generating":
        return "bg-yellow-100 text-yellow-800 border-yellow-200";
      default:
        return "bg-gray-100 text-gray-800 border-gray-200";
    }
  };

  const getStatusText = (status) => {
    switch (status) {
      case "Ready":
        return "✓ Sẵn sàng";
      case "Generating":
        return "⏳ Đang tạo...";
      default:
        return status || "Chưa rõ";
    }
  };

  const getDifficultyColor = (level) => {
    const normalized = level?.toLowerCase();
    switch (normalized) {
      case "beginner":
      case "easy":
      case "binhthuong":
        return "text-green-600 bg-green-50";
      case "intermediate":
      case "medium":
      case "kho":
        return "text-yellow-600 bg-yellow-50";
      case "advanced":
      case "hard":
        return "text-red-600 bg-red-50";
      default:
        return "text-gray-600 bg-gray-50";
    }
  };

  const getDifficultyText = (level) => {
    const normalized = level?.toLowerCase();
    switch (normalized) {
      case "beginner":
      case "easy":
        return "Cơ bản";
      case "intermediate":
      case "medium":
        return "Trung bình";
      case "advanced":
      case "hard":
        return "Nâng cao";
      case "binhthuong":
        return "Bình thường";
      case "kho":
        return "Khó";
      default:
        return level || "N/A";
    }
  };

  // Get course info safely
  const courseName =
    course.courseLayout?.courseName || course.topic || "Khóa học";
  const description =
    course.courseLayout?.description || "Khóa học Tiếng Anh";
  const chapters = course.courseLayout?.chapters || [];
  const duration = course.courseLayout?.duration || null;

  return (
    <div
      onClick={onClick}
      className="bg-white rounded-xl shadow-md hover:shadow-2xl transition-all duration-300 cursor-pointer border border-gray-100 overflow-hidden group"
    >
      {/* Header with gradient */}
      <div className="bg-gradient-to-br from-purple-600 via-purple-500 to-indigo-600 p-6 text-white relative overflow-hidden">
        {/* Background pattern */}
        <div className="absolute inset-0 opacity-10">
          <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+PGRlZnM+PHBhdHRlcm4gaWQ9ImdyaWQiIHdpZHRoPSI2MCIgaGVpZ2h0PSI2MCIgcGF0dGVyblVuaXRzPSJ1c2VyU3BhY2VPblVzZSI+PHBhdGggZD0iTSAxMCAwIEwgMCAwIDAgMTAiIGZpbGw9Im5vbmUiIHN0cm9rZT0id2hpdGUiIHN0cm9rZS13aWR0aD0iMSIvPjwvcGF0dGVybj48L2RlZnM+PHJlY3Qgd2lkdGg9IjEwMCUiIGhlaWdodD0iMTAwJSIgZmlsbD0idXJsKCNncmlkKSIvPjwvc3ZnPg==')]"></div>
        </div>

        <div className="relative z-10">
          <h3 className="text-xl font-bold mb-3 line-clamp-2 group-hover:scale-105 transition-transform">
            {courseName}
          </h3>
          <span
            className={`inline-block px-3 py-1 rounded-full text-xs font-medium border ${getStatusColor(
              course.status
            )}`}
          >
            {getStatusText(course.status)}
          </span>
        </div>
      </div>

      {/* Content */}
      <div className="p-6">
        {/* Description */}
        <p className="text-gray-600 text-sm mb-4 line-clamp-2 min-h-[40px]">
          {description}
        </p>

        {/* Meta info */}
        <div className="space-y-3">
          {/* Topic */}
          <div className="flex items-start text-sm text-gray-700">
            <BookOpen className="w-4 h-4 mr-2 mt-0.5 flex-shrink-0 text-purple-600" />
            <span className="line-clamp-1">{course.topic}</span>
          </div>

          {/* Difficulty */}
          <div className="flex items-center text-sm">
            <Target className="w-4 h-4 mr-2 flex-shrink-0 text-purple-600" />
            <span
              className={`px-2 py-1 rounded-md text-xs font-medium ${getDifficultyColor(
                course.difficultyLevel
              )}`}
            >
              {getDifficultyText(course.difficultyLevel)}
            </span>
          </div>

          {/* Duration */}
          {duration && (
            <div className="flex items-center text-sm text-gray-600">
              <Clock className="w-4 h-4 mr-2 flex-shrink-0 text-purple-600" />
              <span>{duration}</span>
            </div>
          )}

          {/* Chapters */}
          <div className="flex items-center text-sm text-gray-600">
            <div className="w-4 h-4 mr-2 flex-shrink-0 text-purple-600 font-bold">
              📚
            </div>
            <span>{chapters.length} chương học</span>
          </div>
        </div>

        {/* Progress bar for Generating */}
        {course.status === "Generating" && (
          <div className="mt-4 pt-4 border-t border-gray-200">
            <div className="w-full bg-gray-200 rounded-full h-2 overflow-hidden">
              <div className="bg-gradient-to-r from-yellow-400 to-yellow-600 h-2 rounded-full animate-pulse w-2/3"></div>
            </div>
            <p className="text-xs text-gray-500 mt-2">
              Đang tạo nội dung khóa học...
            </p>
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="px-6 py-4 bg-gray-50 border-t border-gray-100 flex items-center justify-between">
        <span className="text-xs text-gray-500">{course.courseType}</span>
        <button className="text-purple-600 hover:text-purple-700 text-sm font-medium transition">
          Xem chi tiết →
        </button>
      </div>
    </div>
  );
}

// Main export with Suspense
export default function DashboardPage() {
  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center min-h-screen">
          <Loader2 className="w-12 h-12 animate-spin text-purple-600" />
        </div>
      }
    >
      <DashboardContent />
    </Suspense>
  );
}