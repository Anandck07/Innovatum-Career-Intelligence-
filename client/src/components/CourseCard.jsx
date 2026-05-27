import Button from "./ui/Button";
import Badge from "./ui/Badge";

const CourseCard = ({ course }) => {
  const title = course?.title || "Untitled course";
  const description = (course?.description || "Course details will be available soon.").trim();
  const shortDescription = description.length > 110 ? `${description.slice(0, 110)}...` : description;
  const isPremium = Number(course?.price) > 0;

  return (
    <article className="group relative bg-white dark:bg-gray-900 rounded-2xl overflow-hidden shadow-md hover:shadow-xl dark:shadow-gray-950/50 transition-all duration-300 hover:-translate-y-1 border border-gray-100 dark:border-gray-800">
      {/* Image */}
      <div className="relative overflow-hidden h-48">
        <img
          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
          src={
            course?.thumbnail ||
            "https://images.unsplash.com/photo-1513258496099-48168024aec0?auto=format&fit=crop&w=600&q=80"
          }
          alt={title}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent" />
        <span
          className={`absolute top-3 right-3 px-3 py-1 rounded-full text-xs font-semibold backdrop-blur-md ${
            isPremium
              ? "bg-accent/90 text-white"
              : "bg-success/90 text-white"
          }`}
        >
          {isPremium ? "Premium" : "Free"}
        </span>
      </div>

      {/* Body */}
      <div className="p-5 flex flex-col gap-3">
        <h3 className="text-lg font-bold text-gray-900 dark:text-white line-clamp-1">
          {title}
        </h3>
        <p className="text-sm text-gray-600 dark:text-gray-400 line-clamp-2 leading-relaxed">
          {shortDescription}
        </p>
        <div className="flex items-center justify-between text-sm">
          <span className="text-gray-500 dark:text-gray-400">
            By {course?.profiles?.name || "Innovatum"}
          </span>
          <span className="font-bold text-primary dark:text-primary-light">
            {isPremium ? `$${course.price}` : "Free"}
          </span>
        </div>
        <Button size="md" className="mt-1 w-full" to={`/courses/${course?.id}`}>
          View Course
        </Button>
      </div>
    </article>
  );
};

export default CourseCard;
