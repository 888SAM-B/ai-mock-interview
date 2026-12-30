import path from 'path';
import fs from 'fs';
import { ResumeAnalysis } from '../models/ResumeAnalysis.js';
import { InterviewSession } from '../models/InterviewSession.js';
import { Evaluation } from '../models/Evaluation.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { assertValidObjectId } from '../utils/validators.js';
import { extractTextFromPdfFile, safeUnlink } from '../services/pdfService.js';
import { analyzeResumeWithGemini } from '../services/geminiService.js';
import { UPLOAD_DIR } from '../middleware/uploadMiddleware.js';

export const analyzeResume = asyncHandler(async (req, res) => {
  const file = req.file;
  if (!file) {
    throw new ApiError(400, 'Please upload a PDF resume file.');
  }

  const cleanupFile = () => safeUnlink(file.path);

  try {
    const jobDescription = String(req.body?.jobDescription || '').trim();
    const title = String(req.body?.title || '').trim();
    const companyName = String(req.body?.companyName || '').trim().slice(0, 100);

    if (jobDescription.length < 40) {
      throw new ApiError(
        400,
        'Please provide a meaningful Job Description (at least 40 characters).'
      );
    }

    const derivedTitle =
      title ||
      jobDescription.split('\n')[0].replace(/[#*]/g, '').trim().slice(0, 80) ||
      'Target Role Analysis';

    const { text: resumeText, pageCount } = await extractTextFromPdfFile(file.path);

    const { data: analysisResult, modelUsed } = await analyzeResumeWithGemini({
      resumeText,
      jobDescription,
      targetRole: derivedTitle,
      companyName,
    });

    const record = await ResumeAnalysis.create({
      user: req.user._id,
      title: derivedTitle.slice(0, 120),
      companyName,
      originalFileName: path.basename(file.originalname || 'resume.pdf').slice(0, 200),
      storedFileName: file.filename,
      fileMimeType: file.mimetype,
      fileSize: file.size,
      pageCount,
      resumeText,
      resumeTextPreview: resumeText.slice(0, 500),
      jobDescription,
      analysis: analysisResult,
      modelUsed,
      analyzedAt: new Date(),
    });

    const safeRecord = await ResumeAnalysis.findById(record._id).lean();
    res.status(201).json({
      success: true,
      message: 'Resume analyzed successfully.',
      data: safeRecord,
    });
  } catch (err) {
    await cleanupFile();
    throw err;
  }
});

export const listResumes = asyncHandler(async (req, res) => {
  const analyses = await ResumeAnalysis.find({ user: req.user._id })
    .sort({ createdAt: -1 })
    .lean();

  res.json({
    success: true,
    data: analyses,
  });
});

export const getResumeById = asyncHandler(async (req, res) => {
  assertValidObjectId(req.params.id, 'resume analysis ID');

  const analysis = await ResumeAnalysis.findOne({
    _id: req.params.id,
    user: req.user._id,
  }).lean();

  if (!analysis) {
    throw new ApiError(404, 'Resume analysis not found.');
  }

  const interviewCount = await InterviewSession.countDocuments({
    user: req.user._id,
    resumeAnalysis: analysis._id,
  });

  res.json({
    success: true,
    data: {
      ...analysis,
      interviewCount,
    },
  });
});

export const downloadResumeFile = asyncHandler(async (req, res) => {
  assertValidObjectId(req.params.id, 'resume analysis ID');

  const analysis = await ResumeAnalysis.findOne({
    _id: req.params.id,
    user: req.user._id,
  })
    .select('+storedFileName originalFileName fileMimeType')
    .lean();

  if (!analysis) {
    throw new ApiError(404, 'Resume file not found.');
  }

  // Ensure path stays strictly inside UPLOAD_DIR (prevent path traversal)
  const safeBase = path.basename(analysis.storedFileName);
  const resolvedPath = path.resolve(UPLOAD_DIR, safeBase);
  if (!resolvedPath.startsWith(UPLOAD_DIR) || !fs.existsSync(resolvedPath)) {
    throw new ApiError(404, 'Stored resume PDF is no longer available on disk.');
  }

  const downloadName = path.basename(analysis.originalFileName || 'resume.pdf').replace(/["\r\n]/g, '');
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="${downloadName}"`);
  fs.createReadStream(resolvedPath).pipe(res);
});

export const deleteResume = asyncHandler(async (req, res) => {
  assertValidObjectId(req.params.id, 'resume analysis ID');

  const analysis = await ResumeAnalysis.findOne({
    _id: req.params.id,
    user: req.user._id,
  }).select('+storedFileName');

  if (!analysis) {
    throw new ApiError(404, 'Resume analysis not found.');
  }

  const sessions = await InterviewSession.find({
    user: req.user._id,
    resumeAnalysis: analysis._id,
  }).select('_id');
  const sessionIds = sessions.map((s) => s._id);

  if (sessionIds.length > 0) {
    await Evaluation.deleteMany({ user: req.user._id, interviewSession: { $in: sessionIds } });
    await InterviewSession.deleteMany({ _id: { $in: sessionIds }, user: req.user._id });
  }

  const safeBase = path.basename(analysis.storedFileName || '');
  if (safeBase) {
    await safeUnlink(path.resolve(UPLOAD_DIR, safeBase));
  }

  await analysis.deleteOne();

  res.json({
    success: true,
    message: 'Resume analysis and associated records deleted.',
  });
});
