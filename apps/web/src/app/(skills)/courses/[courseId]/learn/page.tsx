"use client";

import { getErrorMessage } from "@blih/api-client";
import React, { use, useState, useEffect, useCallback, useMemo } from "react";
import Link from "next/link";
import { ChevronRight, Sparkles, Loader2, Trophy } from "lucide-react";
import AuthGuard from "@/components/auth/AuthGuard";
import { Button, Alert } from "@blih/ui";
import { fetchProtectedCourse, fetchPublicCourse } from "@/lib/courses";
import {
  initializeCoursePayment,
  getCourseProgress,
  markLessonComplete,
  submitQuiz,
  submitAssignment,
} from "@blih/api-client";
import { LearnHeader } from "@/components/learn/LearnHeader";
import { LearnCurriculumSidebar } from "@/components/learn/LearnCurriculumSidebar";
import { LearnPlayerSurface } from "@/components/learn/LearnPlayerSurface";
import {
  type PublicCourse,
  type PublicLesson,
  type CourseStep,
  buildCourseSteps,
} from "@/types/course";

interface PageProps {
  params: Promise<{ courseId: string }>;
}

function LearnContent({ courseId }: { courseId: string }) {
  const [course, setCourse] = useState<PublicCourse | null>(null);
  const [loading, setLoading] = useState(true);
  const [accessDenied, setAccessDenied] = useState(false);
  const [initiatingPayment, setInitiatingPayment] = useState(false);
  const [paymentError, setPaymentError] = useState<string | null>(null);
  const [activeStepIndex, setActiveStepIndex] = useState(0);
  const [quizAnswers, setQuizAnswers] = useState<Record<number, number>>({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);
  const [quizPassed, setQuizPassed] = useState<boolean | null>(null);
  const [quizScore, setQuizScore] = useState<number | null>(null);
  const [completedLessons, setCompletedLessons] = useState<number[]>([]);
  const [lessonPositions, setLessonPositions] = useState<
    Record<string, { lastPosition: number; completed: boolean }>
  >({});
  const [isMarkingComplete, setIsMarkingComplete] = useState(false);
  const [completionError, setCompletionError] = useState<string | null>(null);
  const [assignmentContent, setAssignmentContent] = useState("");
  const [assignmentFile, setAssignmentFile] = useState<File | null>(null);
  const [isSubmittingAssignment, setIsSubmittingAssignment] = useState(false);
  const [assignmentSubmitted, setAssignmentSubmitted] = useState(false);
  const [assignmentError, setAssignmentError] = useState<string | null>(null);
  const [assignmentReviews, setAssignmentReviews] = useState<
    Record<string, { status: "PENDING" | "APPROVED" | "REJECTED"; feedback?: string | null }>
  >({});

  const lessonsList: PublicLesson[] = useMemo(
    () => course?.lessons ?? [],
    [course],
  );
  const steps: CourseStep[] = useMemo(
    () => buildCourseSteps(lessonsList),
    [lessonsList],
  );
  const activeStep = steps[activeStepIndex];

  const refreshProgress = useCallback(
    (lessons: PublicLesson[]) => {
      getCourseProgress(courseId)
        .then((progressData) => {
          if (progressData?.completedLessonIds) {
            const indices = progressData.completedLessonIds
              .map((id: string) => lessons.findIndex((l) => l.id === id))
              .filter((i: number) => i !== -1);
            setCompletedLessons(indices);
          }
          if (progressData?.lessonPositions) {
            setLessonPositions(progressData.lessonPositions);
          }
          if (progressData?.assignmentSubmissions) {
            setAssignmentReviews(
              Object.fromEntries(
                progressData.assignmentSubmissions.map(
                  (submission: { assignmentId: string; status: "PENDING" | "APPROVED" | "REJECTED"; feedback?: string | null }) => [
                    submission.assignmentId,
                    { status: submission.status, feedback: submission.feedback },
                  ],
                ),
              ),
            );
          }
        })
        .catch(console.error);
    },
    [courseId],
  );

  const handlePositionSave = useCallback(
    (lessonId: string, position: number) => {
      setLessonPositions((prev) => ({
        ...prev,
        [lessonId]: {
          lastPosition: position,
          completed: prev[lessonId]?.completed ?? false,
        },
      }));
    },
    [],
  );

  useEffect(() => {
    fetchProtectedCourse(courseId)
      .then((data) => {
        const publicCourse = data as unknown as PublicCourse;
        setCourse(publicCourse);
        refreshProgress(publicCourse.lessons);
      })
      .catch(async (err) => {
        if (err.status === 403 || getErrorMessage(err)?.includes("payment")) {
          setAccessDenied(true);
          try {
            setCourse((await fetchPublicCourse(courseId)) as unknown as PublicCourse);
          } catch {
            // The protected request already provides the actionable access error.
          }
        }
      })
      .finally(() => setLoading(false));
  }, [courseId, refreshProgress]);

  // Reset quiz/assignment state when step changes
  useEffect(() => {
    setQuizAnswers({});
    setQuizSubmitted(false);
    setQuizPassed(null);
    setQuizScore(null);
    setAssignmentContent("");
    setAssignmentFile(null);
    const review = activeStep?.lesson.assignment
      ? assignmentReviews[activeStep.lesson.assignment.id]
      : undefined;
    setAssignmentSubmitted(review?.status === "PENDING" || review?.status === "APPROVED");
    setAssignmentError(
      review?.status === "REJECTED"
        ? review.feedback || "Your submission needs revision. Update it and submit again."
        : null,
    );
    setCompletionError(null);
  }, [activeStepIndex, activeStep, assignmentReviews]);

  const handleUnlockClick = async () => {
    try {
      setInitiatingPayment(true);
      setPaymentError(null);
      const res = await initializeCoursePayment(courseId);
      if (res.checkoutUrl) {
        window.location.href = res.checkoutUrl;
      }
    } catch (err: unknown) {
      setPaymentError(getErrorMessage(err) || "Failed to initialize payment");
    } finally {
      setInitiatingPayment(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white">
        <Loader2 className="w-8 h-8 animate-spin text-[#1E5BFF]" />
      </div>
    );
  }

  if (accessDenied) {
    const formattedPrice = new Intl.NumberFormat("en-US", {
      maximumFractionDigits: 2,
    }).format(course?.price ?? 1000);
    return (
      <div className="min-h-screen bg-[#FDFBFD] flex flex-col justify-center items-center px-4 py-12">
        <div className="w-full max-w-lg text-center">
          <div className="bg-white border border-[#D9CEDF] shadow-xl rounded-2xl p-8 space-y-6">
            <div className="w-16 h-16 bg-[#EEF3FF] rounded-full flex items-center justify-center mx-auto border border-[#C5D7FF]">
              <Sparkles className="w-8 h-8 text-[#1E5BFF]" />
            </div>
            <div className="space-y-2">
              <h1 className="font-display text-2xl font-bold text-[#17131F]">
                Skills Access Required
              </h1>
              <p className="text-[#6E6678] text-sm leading-relaxed">
                Full lesson content, video streams, downloadable resources, and
                quizzes are protected. Make a one-time{" "}
                <strong className="text-[#17131F]">{formattedPrice} ETB</strong>{" "}
                payment via Chapa to unlock this course permanently.
              </p>
            </div>

            {paymentError && (
              <Alert variant="error" className="text-xs text-left">
                {paymentError}
              </Alert>
            )}

            <div className="space-y-3 pt-2">
              <Button
                variant="primary"
                size="lg"
                className="w-full flex items-center justify-center gap-2"
                onClick={handleUnlockClick}
                isLoading={initiatingPayment}
              >
                <span>Unlock This Course ({formattedPrice} ETB)</span>
                <ChevronRight className="w-4 h-4 ml-1" />
              </Button>

              <Link href={`/courses/${courseId}`} className="block">
                <Button variant="ghost" size="sm" className="w-full">
                  Return to Course Overview
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const totalLessons = lessonsList.length || 1;
  const totalSteps = steps.length || 1;
  const progressPercent = Math.round(
    (completedLessons.length / totalLessons) * 100,
  );
  const isCourseComplete =
    totalLessons > 0 && completedLessons.length === totalLessons;

  const handlePrevStep = () => {
    if (activeStepIndex > 0) {
      setActiveStepIndex(activeStepIndex - 1);
    }
  };

  const handleNextStep = () => {
    if (activeStepIndex + 1 < steps.length) {
      setActiveStepIndex(activeStepIndex + 1);
    }
  };

  const handleCompleteCurrentStep = async () => {
    if (!activeStep) return;
    setIsMarkingComplete(true);
    setCompletionError(null);
    try {
      const hasQuizOrAssignment =
        !!activeStep.lesson.quiz || !!activeStep.lesson.assignment;

      if (!hasQuizOrAssignment) {
        await markLessonComplete(activeStep.lessonId);
        if (!completedLessons.includes(activeStep.lessonIndex)) {
          setCompletedLessons((prev) => [...prev, activeStep.lessonIndex]);
        }
      }
      if (activeStepIndex + 1 < steps.length) {
        setActiveStepIndex(activeStepIndex + 1);
      }
    } catch (e: unknown) {
      setCompletionError(getErrorMessage(e) || "Could not mark step complete");
    } finally {
      setIsMarkingComplete(false);
    }
  };

  const handleQuizSubmit = async () => {
    if (!activeStep?.lesson?.quiz) return;
    const questions = activeStep.lesson.quiz.questions ?? [];
    if (Object.keys(quizAnswers).length !== questions.length) return;
    const answers = questions.map((_, i: number) => quizAnswers[i] ?? 0);

    try {
      const result = await submitQuiz(activeStep.lesson.quiz.id, answers);
      setQuizSubmitted(true);
      setQuizPassed(result.passed);
      setQuizScore(result.score);
      if (result.passed) {
        if (!completedLessons.includes(activeStep.lessonIndex)) {
          setCompletedLessons((prev) => [...prev, activeStep.lessonIndex]);
        }
      }
    } catch (e: unknown) {
      setCompletionError(getErrorMessage(e) || "Failed to submit quiz");
    }
  };

  const handleAssignmentSubmit = async () => {
    if (!activeStep?.lesson?.assignment) return;
    if (!assignmentContent && !assignmentFile) {
      setAssignmentError("Please provide a text response or upload a file.");
      return;
    }
    setIsSubmittingAssignment(true);
    setAssignmentError(null);
    try {
      await submitAssignment(
        activeStep.lesson.assignment.id,
        assignmentContent || undefined,
        assignmentFile || undefined,
      );
      setAssignmentSubmitted(true);
      setAssignmentReviews((previous) => ({
        ...previous,
        [activeStep.lesson.assignment!.id]: { status: "PENDING" },
      }));
    } catch (e: unknown) {
      setAssignmentError(getErrorMessage(e) || "Failed to submit assignment");
    } finally {
      setIsSubmittingAssignment(false);
    }
  };

  const handleQuizRetry = () => {
    setQuizSubmitted(false);
    setQuizPassed(null);
    setQuizScore(null);
    setQuizAnswers({});
    setCompletionError(null);
  };

  const isCurrentLessonComplete = activeStep
    ? completedLessons.includes(activeStep.lessonIndex)
    : false;

  return (
    <div className="min-h-screen bg-white text-[#17131F] flex flex-col antialiased">
      <LearnHeader
        courseId={courseId}
        courseTitle={course?.title}
        activeLessonTitle={activeStep?.lessonTitle || activeStep?.title}
        activeLessonIndex={activeStep?.lessonIndex ?? 0}
        totalLessons={totalLessons}
        progressPercent={progressPercent}
      />

      {/* Course Completion Banner */}
      {isCourseComplete && (
        <div className="bg-gradient-to-r from-[#00A859] to-[#2E8F79] text-white px-6 py-4 flex items-center justify-between gap-4 flex-wrap">
          <div className="flex items-center gap-3">
            <Trophy className="w-6 h-6 flex-shrink-0" />
            <div>
              <p className="font-display font-bold text-base">
                🎉 Course Complete!
              </p>
              <p className="text-sm text-white/80">
                You&apos;ve completed all {totalLessons} modules in{" "}
                {course?.title}.
              </p>
            </div>
          </div>
          <Link href={`/certificates?courseId=${course?.id}`}>
            <Button variant="secondary" size="sm">
              View Certificate
            </Button>
          </Link>
        </div>
      )}

      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 max-w-[1600px] w-full mx-auto">
        <LearnPlayerSurface
          courseTitle={course?.title}
          activeStep={activeStep}
          activeStepIndex={activeStepIndex}
          totalSteps={totalSteps}
          lessonPositions={lessonPositions}
          onPositionSave={handlePositionSave}
          onPrevStep={handlePrevStep}
          onNextStep={handleNextStep}
          selectedQuizOption={quizAnswers}
          setSelectedQuizOption={(qIdx: number, optIdx: number) =>
            setQuizAnswers((prev) => ({ ...prev, [qIdx]: optIdx }))
          }
          quizSubmitted={quizSubmitted}
          quizPassed={quizPassed}
          quizScore={quizScore}
          onSubmitQuiz={handleQuizSubmit}
          onRetryQuiz={handleQuizRetry}
          assignmentContent={assignmentContent}
          setAssignmentContent={setAssignmentContent}
          assignmentFile={assignmentFile}
          setAssignmentFile={setAssignmentFile}
          assignmentSubmitted={assignmentSubmitted}
          assignmentReview={
            activeStep?.lesson.assignment
              ? assignmentReviews[activeStep.lesson.assignment.id]
              : undefined
          }
          assignmentError={assignmentError}
          onSubmitAssignment={handleAssignmentSubmit}
          isSubmittingAssignment={isSubmittingAssignment}
          onCompleteStep={handleCompleteCurrentStep}
          isMarkingComplete={isMarkingComplete}
          completionError={completionError}
          isCurrentLessonComplete={isCurrentLessonComplete}
        />

        <LearnCurriculumSidebar
          lessons={lessonsList}
          steps={steps}
          activeStepIndex={activeStepIndex}
          completedLessons={completedLessons}
          onSelectStep={(idx) => {
            setActiveStepIndex(idx);
          }}
        />
      </div>
    </div>
  );
}

export default function LearnPage({ params }: PageProps) {
  const resolvedParams = use(params);
  return (
    <AuthGuard allowedRoles={["TALENT", "ADMIN"]}>
      <LearnContent courseId={resolvedParams.courseId} />
    </AuthGuard>
  );
}
