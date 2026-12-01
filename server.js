
import express from "express";
import cors from "cors";
import morgan from "morgan";
import dotenv from "dotenv";
import jwt from "jsonwebtoken";
import { createClient } from "@supabase/supabase-js";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// ==========================================
// SUPABASE CONNECTION
// ==========================================

if (
  !process.env.SUPABASE_URL ||
  !process.env.SUPABASE_KEY ||
  !process.env.JWT_SECRET
) {
  console.error("Missing environment variables in .env");
  process.exit(1);
}

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_KEY,
  {
    auth: {
      autoRefreshToken: false,
      persistSession: false
    }
  }
);

// ==========================================
// MIDDLEWARE
// ==========================================

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(morgan("dev"));
app.use(express.static("public"));

// ==========================================
// HELPERS
// ==========================================

function errorResponse(res, error, status = 500) {
  console.error("ERROR:", error);

  return res.status(status).json({
    success: false,
    message: error?.message || "Something went wrong",
    code: error?.code || null
  });
}

function createToken(user) {
  return jwt.sign(
    {
      id: user.id,
      email: user.email,
      role: user.role
    },
    process.env.JWT_SECRET,
    { expiresIn: "7d" }
  );
}

// ==========================================
// AUTHENTICATION MIDDLEWARE
// ==========================================

function authMiddleware(req, res, next) {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({
      success: false,
      message: "Authentication required"
    });
  }

  const token = authHeader.split(" ")[1];

  try {
    req.user = jwt.verify(token, process.env.JWT_SECRET);
    next();
  } catch {
    return res.status(401).json({
      success: false,
      message: "Invalid or expired token"
    });
  }
}

function adminMiddleware(req, res, next) {
  if (req.user.role !== "admin") {
    return res.status(403).json({
      success: false,
      message: "Admin access required"
    });
  }

  next();
}

// ==========================================
// HEALTH CHECK
// ==========================================

app.get("/api/health", async (req, res) => {
  try {
    const { error } = await supabase
      .from("items")
      .select("id")
      .limit(1);

    if (error) return errorResponse(res, error);

    res.json({
      success: true,
      message: "Supabase connected successfully",
      database: "Supabase"
    });
  } catch (error) {
    errorResponse(res, error);
  }
});

// ==========================================
// REGISTER
// FIXED: profiles duplicate primary key
// ==========================================

app.post("/api/auth/register", async (req, res) => {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({
        success: false,
        message: "Name, email and password are required"
      });
    }

    if (password.length < 6) {
      return res.status(400).json({
        success: false,
        message: "Password must be at least 6 characters"
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    // 1. Create user in Supabase Auth
    const { data: authData, error: authError } =
      await supabase.auth.admin.createUser({
        email: normalizedEmail,
        password,
        email_confirm: true,
        user_metadata: {
          full_name: name
        }
      });

    if (authError) {
      return res.status(400).json({
        success: false,
        message: authError.message
      });
    }

    const authUser = authData.user;

    // 2. Upsert profile.
    // If a database trigger has already created the profile,
    // update it instead of creating a duplicate primary key.
    const { data: profile, error: profileError } =
      await supabase
        .from("profiles")
        .upsert(
          {
            id: authUser.id,
            full_name: name,
            email: normalizedEmail,
            role: "student"
          },
          {
            onConflict: "id"
          }
        )
        .select()
        .single();

    if (profileError) {
      console.error("Profile creation error:", profileError);

      // Roll back Auth account if profile creation fails
      await supabase.auth.admin.deleteUser(authUser.id);

      return errorResponse(res, profileError, 400);
    }

    // 3. Create JWT
    const user = {
      id: profile.id,
      name: profile.full_name,
      email: profile.email,
      role: profile.role
    };

    const token = createToken(user);

    return res.status(201).json({
      success: true,
      message: "Registration successful",
      token,
      user
    });

  } catch (error) {
    return errorResponse(res, error);
  }
});

// ==========================================
// LOGIN
// ==========================================

app.post("/api/auth/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: "Email and password are required"
      });
    }

    // Verify credentials using Supabase Auth
    const { data: authData, error: loginError } =
      await supabase.auth.signInWithPassword({
        email: email.trim().toLowerCase(),
        password
      });

    if (loginError) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password"
      });
    }

    // Retrieve profile
    const { data: profile, error: profileError } =
      await supabase
        .from("profiles")
        .select("*")
        .eq("id", authData.user.id)
        .single();

    if (profileError) {
      return errorResponse(res, profileError);
    }

    const user = {
      id: profile.id,
      name: profile.full_name,
      email: profile.email,
      role: profile.role
    };

    const token = createToken(user);

    res.json({
      success: true,
      message: "Login successful",
      token,
      user
    });

  } catch (error) {
    errorResponse(res, error);
  }
});

// ==========================================
// CURRENT USER
// ==========================================

app.get("/api/auth/me", authMiddleware, async (req, res) => {
  try {
    const { data, error } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", req.user.id)
      .single();

    if (error) return errorResponse(res, error);

    res.json({
      success: true,
      user: data
    });

  } catch (error) {
    errorResponse(res, error);
  }
});

// ==========================================
// GET ITEMS
// ==========================================

app.get("/api/items", async (req, res) => {
  try {
    const { q, category, type, location } = req.query;

    let query = supabase
      .from("items")
      .select("*")
      .order("created_at", { ascending: false });

    if (q) {
      query = query.ilike("item_name", `%${q}%`);
    }

    if (category) {
      query = query.eq("category", category);
    }

    if (type) {
      query = query.eq("item_type", type);
    }

    if (location) {
      query = query.ilike("location", `%${location}%`);
    }

    const { data, error } = await query;

    if (error) return errorResponse(res, error);

    res.json({
      success: true,
      count: data.length,
      items: data
    });

  } catch (error) {
    errorResponse(res, error);
  }
});

// ==========================================
// GET SINGLE ITEM
// ==========================================

app.get("/api/items/:id", async (req, res) => {
  try {
    const { data, error } = await supabase
      .from("items")
      .select("*")
      .eq("id", req.params.id)
      .single();

    if (error) return errorResponse(res, error, 404);

    res.json({
      success: true,
      item: data
    });

  } catch (error) {
    errorResponse(res, error);
  }
});

// ==========================================
// CREATE ITEM
// ==========================================

app.post("/api/items", authMiddleware, async (req, res) => {
  try {
    const {
      item_name,
      category,
      description,
      location,
      item_date,
      item_type,
      image_url
    } = req.body;

    if (
      !item_name ||
      !category ||
      !description ||
      !location ||
      !item_type
    ) {
      return res.status(400).json({
        success: false,
        message: "Please fill in all required fields"
      });
    }

    if (!["lost", "found"].includes(item_type)) {
      return res.status(400).json({
        success: false,
        message: "Invalid item type"
      });
    }

    // Insert directly into Supabase items table
    const { data, error } = await supabase
      .from("items")
      .insert({
        user_id: req.user.id,
        item_name,
        category,
        description,
        location,
        item_date: item_date || new Date().toISOString().slice(0, 10),
        item_type,
        image_url: image_url || null,
        status: "active"
      })
      .select()
      .single();

    if (error) return errorResponse(res, error, 400);

    res.status(201).json({
      success: true,
      message: "Item successfully saved to Supabase",
      item: data
    });

  } catch (error) {
    errorResponse(res, error);
  }
});

// ==========================================
// UPDATE ITEM
// ==========================================

app.patch("/api/items/:id", authMiddleware, async (req, res) => {
  try {
    const { data: existing, error: fetchError } = await supabase
      .from("items")
      .select("*")
      .eq("id", req.params.id)
      .single();

    if (fetchError) return errorResponse(res, fetchError, 404);

    if (
      existing.user_id !== req.user.id &&
      req.user.role !== "admin"
    ) {
      return res.status(403).json({
        success: false,
        message: "You are not allowed to update this item"
      });
    }

    const allowedFields = [
      "item_name",
      "category",
      "description",
      "location",
      "item_date",
      "item_type",
      "image_url",
      "status"
    ];

    const updates = {};

    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    }

    const { data, error } = await supabase
      .from("items")
      .update(updates)
      .eq("id", req.params.id)
      .select()
      .single();

    if (error) return errorResponse(res, error);

    res.json({
      success: true,
      message: "Item updated successfully",
      item: data
    });

  } catch (error) {
    errorResponse(res, error);
  }
});

// ==========================================
// DELETE ITEM
// ==========================================

app.delete("/api/items/:id", authMiddleware, async (req, res) => {
  try {
    const { data: existing, error: fetchError } = await supabase
      .from("items")
      .select("*")
      .eq("id", req.params.id)
      .single();

    if (fetchError) return errorResponse(res, fetchError, 404);

    if (
      existing.user_id !== req.user.id &&
      req.user.role !== "admin"
    ) {
      return res.status(403).json({
        success: false,
        message: "You are not allowed to delete this item"
      });
    }

    const { error } = await supabase
      .from("items")
      .delete()
      .eq("id", req.params.id);

    if (error) return errorResponse(res, error);

    res.json({
      success: true,
      message: "Item deleted successfully"
    });

  } catch (error) {
    errorResponse(res, error);
  }
});

// ==========================================
// CREATE CLAIM
// ==========================================

app.post("/api/claims", authMiddleware, async (req, res) => {
  try {
    const { item_id, claim_message } = req.body;

    if (!item_id || !claim_message) {
      return res.status(400).json({
        success: false,
        message: "Item ID and claim message are required"
      });
    }

    const { data, error } = await supabase
      .from("claims")
      .insert({
        item_id,
        claimant_id: req.user.id,
        claim_message,
        status: "pending"
      })
      .select()
      .single();

    if (error) return errorResponse(res, error, 400);

    res.status(201).json({
      success: true,
      message: "Claim submitted successfully",
      claim: data
    });

  } catch (error) {
    errorResponse(res, error);
  }
});

// ==========================================
// MY CLAIMS
// ==========================================

app.get("/api/claims/mine", authMiddleware, async (req, res) => {
  try {
    const { data, error } = await supabase
      .from("claims")
      .select("*")
      .eq("claimant_id", req.user.id)
      .order("created_at", { ascending: false });

    if (error) return errorResponse(res, error);

    res.json({
      success: true,
      claims: data
    });

  } catch (error) {
    errorResponse(res, error);
  }
});

// ==========================================
// CLAIMS RECEIVED
// ==========================================

app.get("/api/claims/received", authMiddleware, async (req, res) => {
  try {
    const { data: items, error: itemsError } = await supabase
      .from("items")
      .select("id")
      .eq("user_id", req.user.id);

    if (itemsError) return errorResponse(res, itemsError);

    const itemIds = items.map(item => item.id);

    if (!itemIds.length) {
      return res.json({
        success: true,
        claims: []
      });
    }

    const { data, error } = await supabase
      .from("claims")
      .select("*")
      .in("item_id", itemIds)
      .order("created_at", { ascending: false });

    if (error) return errorResponse(res, error);

    res.json({
      success: true,
      claims: data
    });

  } catch (error) {
    errorResponse(res, error);
  }
});

// ==========================================
// ADMIN REVIEW CLAIM
// ==========================================

app.patch(
  "/api/claims/:id/review",
  authMiddleware,
  adminMiddleware,
  async (req, res) => {
    try {
      const { status, review_note } = req.body;

      if (!["approved", "rejected"].includes(status)) {
        return res.status(400).json({
          success: false,
          message: "Status must be approved or rejected"
        });
      }

      const { data, error } = await supabase
        .from("claims")
        .update({
          status,
          review_note: review_note || "",
          reviewed_by: req.user.id
        })
        .eq("id", req.params.id)
        .select()
        .single();

      if (error) return errorResponse(res, error);

      res.json({
        success: true,
        message: "Claim reviewed successfully",
        claim: data
      });

    } catch (error) {
      errorResponse(res, error);
    }
  }
);

// ==========================================
// DASHBOARD
// ==========================================

app.get("/api/dashboard", authMiddleware, async (req, res) => {
  try {
    const [
      myItems,
      myClaims,
      ownedItems
    ] = await Promise.all([
      supabase
        .from("items")
        .select("*", { count: "exact", head: true })
        .eq("user_id", req.user.id),

      supabase
        .from("claims")
        .select("*", { count: "exact", head: true })
        .eq("claimant_id", req.user.id),

      supabase
        .from("items")
        .select("id")
        .eq("user_id", req.user.id)
      ]);

    if (myItems.error) return errorResponse(res, myItems.error);
    if (myClaims.error) return errorResponse(res, myClaims.error);
    if (ownedItems.error) return errorResponse(res, ownedItems.error);

    const itemIds = ownedItems.data.map(item => item.id);
    let receivedCount = 0;

    if (itemIds.length > 0) {
      const { count, error } = await supabase
        .from("claims")
        .select("*", { count: "exact", head: true })
        .in("item_id", itemIds);

      if (error) return errorResponse(res, error);

      receivedCount = count || 0;
    }

    res.json({
      success: true,
      stats: {
        myItems: myItems.count || 0,
        myClaims: myClaims.count || 0,
        receivedClaims: receivedCount
      }
    });

  } catch (error) {
    errorResponse(res, error);
  }
});

// ==========================================
// ADMIN STATISTICS
// ==========================================

app.get(
  "/api/admin/stats",
  authMiddleware,
  adminMiddleware,
  async (req, res) => {
    try {
      const [items, claims, profiles] = await Promise.all([
        supabase.from("items").select("*", {
          count: "exact",
          head: true
        }),

        supabase.from("claims").select("*", {
          count: "exact",
          head: true
        }),

        supabase.from("profiles").select("*", {
          count: "exact",
          head: true
        })
      ]);

      if (items.error) return errorResponse(res, items.error);
      if (claims.error) return errorResponse(res, claims.error);
      if (profiles.error) return errorResponse(res, profiles.error);

      res.json({
        success: true,
        stats: {
          totalItems: items.count || 0,
          totalClaims: claims.count || 0,
          totalUsers: profiles.count || 0
        }
      });

    } catch (error) {
      errorResponse(res, error);
    }
  }
);

// ==========================================
// NOT FOUND
// ==========================================

app.use("/api", (req, res) => {
  res.status(404).json({
    success: false,
    message: "API endpoint not found"
  });
});

// ==========================================
// START SERVER
// ==========================================

app.listen(PORT, () => {
  console.log("====================================");
  console.log("FOUND@SAI LOST & FOUND PORTAL");
  console.log(`Server running: http://localhost:${PORT}`);
  console.log("Database: Supabase");
  console.log("====================================");
});
