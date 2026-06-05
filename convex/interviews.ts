import { mutation, query } from "./_generated/server";
import { v } from "convex/values";

export const getAllInterviews = query({
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Unauthorized");

    return await ctx.db.query("interviews").collect();
  },
});

export const getMyInterviews = query({
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();

    console.log("CURRENT USER:", identity?.subject);

    if (!identity) return [];

    const candidateInterviews = await ctx.db
      .query("interviews")
      .withIndex("by_candidate_id", (q) =>
        q.eq("candidateId", identity.subject)
      )
      .collect();

    console.log("CANDIDATE INTERVIEWS:", candidateInterviews);

    const allInterviews = await ctx.db
      .query("interviews")
      .collect();

    const interviewerInterviews = allInterviews.filter(
      (interview) =>
        interview.interviewerIds &&
        interview.interviewerIds.includes(identity.subject)
    );

    console.log("INTERVIEWER INTERVIEWS:", interviewerInterviews);

    const uniqueInterviews = [
      ...candidateInterviews,
      ...interviewerInterviews.filter(
        (interview) =>
          !candidateInterviews.some(
            (candidateInterview) =>
              candidateInterview._id === interview._id
          )
      ),
    ];

    console.log("FINAL INTERVIEWS:", uniqueInterviews);

    return uniqueInterviews;
  },
});

export const getInterviewByStreamCallId = query({
  args: { streamCallId: v.string() },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("interviews")
      .withIndex("by_stream_call_id", (q) =>
        q.eq("streamCallId", args.streamCallId)
      )
      .first();
  },
});

export const createInterview = mutation({
  args: {
    title: v.string(),
    description: v.optional(v.string()),
    startTime: v.number(),
    status: v.string(),
    streamCallId: v.string(),
    candidateId: v.string(),
    interviewerIds: v.array(v.string()),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Unauthorized");

    return await ctx.db.insert("interviews", {
      ...args,
    });
  },
});

export const updateInterviewStatus = mutation({
  args: {
    id: v.id("interviews"),
    status: v.string(),
  },
  handler: async (ctx, args) => {
    return await ctx.db.patch(args.id, {
      status: args.status,
      ...(args.status === "completed"
        ? { endTime: Date.now() }
        : {}),
    });
  },
});